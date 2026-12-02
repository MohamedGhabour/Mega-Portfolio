import { Router, Request } from 'express'
import { z } from 'zod'
import crypto from 'crypto'
import { ContactModel } from './contact.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { NotFoundError } from '../../shared/errors/app-error'
import { rateLimiter } from '../../shared/middleware/rate-limiter'
import { paginationSchema } from '../../shared/utils/pagination'
import { sendEmail } from '../../shared/email/email.service'
import { contactConfirmationTemplate } from '../../shared/email/templates/contact-confirmation'

const submitSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(3).max(200),
  message: z.string().min(10).max(2000),
})

function getHashedIp(req: Request): string {
  const raw = req.ip ?? req.socket.remoteAddress ?? 'unknown'
  return crypto.createHash('sha256').update(raw).digest('hex')
}

export const contactRouter: ReturnType<typeof Router> = Router()

contactRouter.post('/', rateLimiter.contact, async (req, res, next) => {
  try {
    const dto = submitSchema.parse(req.body)
    const inquiry = await ContactModel.create({ ...dto, ipAddress: getHashedIp(req) })
    sendEmail({
      to: dto.email,
      subject: 'Message received',
      html: contactConfirmationTemplate({ name: dto.name, subject: dto.subject }),
    }).catch((err: unknown) => console.error('[email:contact-confirmation]', err))
    res.status(201).json({ data: { id: inquiry._id, message: 'Inquiry submitted' } })
  } catch (err) { next(err) }
})

contactRouter.get('/', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query)
    const filter: Record<string, unknown> = {}
    if (req.query['status']) filter['status'] = req.query['status']
    const [items, total] = await Promise.all([
      ContactModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ContactModel.countDocuments(filter),
    ])
    res.json({ data: items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } })
  } catch (err) { next(err) }
})

contactRouter.get('/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const item = await ContactModel.findById(String(req.params['id']))
    if (!item) throw new NotFoundError('Inquiry')
    // Auto-mark as read
    if (item.status === 'new') {
      item.status = 'read'
      await item.save()
    }
    res.json({ data: item })
  } catch (err) { next(err) }
})

contactRouter.patch('/:id/status', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const { status } = z.object({
      status: z.enum(['new', 'read', 'replied', 'archived', 'spam']),
    }).parse(req.body)
    const item = await ContactModel.findByIdAndUpdate(
      String(req.params['id']),
      { $set: { status } },
      { new: true }
    )
    if (!item) throw new NotFoundError('Inquiry')
    res.json({ data: item })
  } catch (err) { next(err) }
})
