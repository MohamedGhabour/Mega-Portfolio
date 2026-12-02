import { Router } from 'express'
import { z } from 'zod'
import { ServiceModel } from './services.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { NotFoundError } from '../../shared/errors/app-error'

const localizedSchema = z.object({ en: z.string().default(''), ar: z.string().default('') })

const serviceSchema = z.object({
  title: localizedSchema,
  description: localizedSchema.optional(),
  priceRange: localizedSchema.optional(),
  duration: z.string().optional(),
  bookingEnabled: z.boolean().default(false),
  order: z.number().default(0),
})

export const servicesRouter: ReturnType<typeof Router> = Router()

servicesRouter.get('/', async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {}
    if (req.query['bookingEnabled'] === 'true') filter['bookingEnabled'] = true
    const items = await ServiceModel.find(filter).sort({ order: 1 }).lean()
    res.json({ data: items })
  } catch (err) { next(err) }
})

servicesRouter.post('/', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const dto = serviceSchema.parse(req.body)
    const item = await ServiceModel.create(dto)
    res.status(201).json({ data: item.toObject() })
  } catch (err) { next(err) }
})

servicesRouter.put('/:id', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const dto = serviceSchema.partial().parse(req.body)
    const item = await ServiceModel.findByIdAndUpdate(
      String(req.params['id']),
      { $set: dto },
      { new: true, runValidators: true }
    )
    if (!item) throw new NotFoundError('Service')
    res.json({ data: item })
  } catch (err) { next(err) }
})

servicesRouter.delete('/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const result = await ServiceModel.deleteOne({ _id: String(req.params['id']) })
    if (result.deletedCount === 0) throw new NotFoundError('Service')
    res.status(204).end()
  } catch (err) { next(err) }
})
