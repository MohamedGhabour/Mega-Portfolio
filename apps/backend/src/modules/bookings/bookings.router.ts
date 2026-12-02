import { Router } from 'express'
import { z } from 'zod'
import { BookingModel } from './booking.model'
import { ServiceModel } from '../services/services.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { NotFoundError, ConflictError } from '../../shared/errors/app-error'
import { paginationSchema } from '../../shared/utils/pagination'
import { rateLimiter } from '../../shared/middleware/rate-limiter'
import { sendEmail } from '../../shared/email/email.service'
import { bookingPendingTemplate, bookingConfirmedTemplate, bookingCancelledTemplate } from '../../shared/email/templates/booking-confirmed'

const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  slotStart: z.string().datetime(),
  slotEnd: z.string().datetime(),
  visitorName: z.string().min(2).max(100),
  visitorEmail: z.string().email(),
  visitorTimezone: z.string().optional(),
  message: z.string().max(1000).optional(),
})

export const bookingsRouter: ReturnType<typeof Router> = Router()

// Public: get availability for a month
bookingsRouter.get('/availability/month', async (req, res, next) => {
  try {
    const { year, month } = z.object({
      year: z.coerce.number().int().min(2024).max(2030),
      month: z.coerce.number().int().min(1).max(12),
    }).parse(req.query)

    const start = new Date(year, month - 1, 1)
    const end = new Date(year, month, 0, 23, 59, 59)

    const bookings = await BookingModel.find({
      slotStart: { $gte: start, $lte: end },
      status: { $in: ['pending', 'confirmed'] },
    }).select('slotStart').lean()

    const bookedDates = new Set(
      bookings.map((b) => b.slotStart.toISOString().slice(0, 10))
    )

    const availability: Record<string, boolean> = {}
    const daysInMonth = new Date(year, month, 0).getDate()
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      availability[dateStr] = !bookedDates.has(dateStr)
    }

    res.json({ data: availability })
  } catch (err) { next(err) }
})

// Public: get slots for a date
bookingsRouter.get('/slots', async (req, res, next) => {
  try {
    const { date } = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(req.query)
    const dayStart = new Date(`${date}T00:00:00.000Z`)
    const dayEnd = new Date(`${date}T23:59:59.999Z`)

    const booked = await BookingModel.find({
      slotStart: { $gte: dayStart, $lte: dayEnd },
      status: { $in: ['pending', 'confirmed'] },
    }).select('slotStart slotEnd').lean()

    res.json({ data: booked.map((b) => ({ id: b._id, startUtc: b.slotStart, endUtc: b.slotEnd })) })
  } catch (err) { next(err) }
})

// Public: create booking (rate-limited by booking limiter)
bookingsRouter.post('/', rateLimiter.booking, async (req, res, next) => {
  try {
    const dto = createBookingSchema.parse(req.body)
    const slotStart = new Date(dto.slotStart)
    const slotEnd = new Date(dto.slotEnd)

    // Check slot availability
    const conflict = await BookingModel.findOne({
      slotStart,
      status: { $in: ['pending', 'confirmed'] },
    })
    if (conflict) throw new ConflictError('This slot is no longer available')

    const booking = await BookingModel.create({
      ...dto,
      slotStart,
      slotEnd,
      status: 'pending',
    })

    // Fire-and-forget confirmation email to visitor
    const service = await ServiceModel.findById(dto.serviceId).lean()
    const serviceName = service?.title?.en ?? 'Service'
    const dateStr = slotStart.toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' })
    sendEmail({
      to: dto.visitorEmail,
      subject: 'Booking request received',
      html: bookingPendingTemplate({ name: dto.visitorName, serviceName, date: dateStr }),
    }).catch(() => undefined)

    res.status(201).json({ data: { bookingId: booking._id, status: booking.status } })
  } catch (err) { next(err) }
})

// Admin: list bookings
bookingsRouter.get('/', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query)
    const filter: Record<string, unknown> = {}
    if (req.query['status']) filter['status'] = req.query['status']
    const [items, total] = await Promise.all([
      BookingModel.find(filter).sort({ slotStart: 1 }).skip((page - 1) * limit).limit(limit).lean(),
      BookingModel.countDocuments(filter),
    ])
    res.json({ data: items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } })
  } catch (err) { next(err) }
})

// Admin: confirm booking
bookingsRouter.post('/:id/confirm', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const booking = await BookingModel.findByIdAndUpdate(
      String(req.params['id']),
      { $set: { status: 'confirmed', confirmedAt: new Date() } },
      { new: true }
    )
    if (!booking) throw new NotFoundError('Booking')

    const service = await ServiceModel.findById(booking.serviceId).lean()
    const serviceName = service?.title?.en ?? 'Service'
    const dateStr = booking.slotStart.toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' })
    sendEmail({
      to: booking.visitorEmail,
      subject: 'Your booking is confirmed',
      html: bookingConfirmedTemplate({ name: booking.visitorName, serviceName, date: dateStr }),
    }).catch(() => undefined)

    res.json({ data: { status: booking.status } })
  } catch (err) { next(err) }
})

// Admin: cancel booking
bookingsRouter.post('/:id/cancel', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const { reason } = z.object({ reason: z.string().optional() }).parse(req.body)
    const booking = await BookingModel.findByIdAndUpdate(
      String(req.params['id']),
      { $set: { status: 'cancelled', cancelledAt: new Date(), cancelledReason: reason ?? '' } },
      { new: true }
    )
    if (!booking) throw new NotFoundError('Booking')

    const service = await ServiceModel.findById(booking.serviceId).lean()
    const serviceName = service?.title?.en ?? 'Service'
    const dateStr = booking.slotStart.toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' })
    sendEmail({
      to: booking.visitorEmail,
      subject: 'Booking cancelled',
      html: bookingCancelledTemplate({ name: booking.visitorName, serviceName, date: dateStr }),
    }).catch(() => undefined)

    res.json({ data: { status: booking.status } })
  } catch (err) { next(err) }
})
