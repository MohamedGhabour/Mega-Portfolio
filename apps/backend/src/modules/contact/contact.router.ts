import { Router, Request } from 'express'
import { z } from 'zod'
import crypto from 'crypto'
import { ContactModel } from './contact.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { NotFoundError } from '../../shared/errors/app-error'
import { rateLimiter } from '../../shared/middleware/rate-limiter'
import { paginationSchema } from '../../shared/utils/pagination'

const submitSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(3).max(200),
  message: z.string().min(10).max(2000),
  serviceId: z.string().optional(),
})

function hashIp(req: Request): string {
  const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown'
  return crypto.createHash('sha256').update(ip + process.env['JWT_SECRET']).digest('hex').slice(0, 16)
}

export const contactRouter: ReturnType<typeof Router> = Router()

contactRouter.post('/', rateLimiter.contact, async (req, res, next) => {
  try {
    const dto = submitSchema.parse(req.body)
    const inquiry = await ContactModel.create({ ...dto, ipHash: hashIp(req) })
    res.status(201).json({ data: { id: inquiry._id, message: 'Message received. I will reply within 24 hours.' } })
  } catch (err) { next(err) }
})

contactRouter.get('/', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query)
    const { status } = req.query as { status?: string }
    const filter = status ? { status } : {}
    const [items, total] = await Promise.all([
      ContactModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ContactModel.countDocuments(filter),
    ])
    res.json({ data: items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } })
  } catch (err) { next(err) }
})

contactRouter.patch('/:id/status', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const { status } = req.body as { status: string }
    const item = await ContactModel.findByIdAndUpdate(req.params['id'], { $set: { status } }, { new: true })
    if (!item) throw new NotFoundError('Inquiry')
    res.json({ data: item })
  } catch (err) { next(err) }
})
