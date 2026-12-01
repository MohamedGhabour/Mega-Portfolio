import { Router } from 'express'
import { ServiceModel } from './services.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { NotFoundError } from '../../shared/errors/app-error'

export const servicesRouter: ReturnType<typeof Router> = Router()

servicesRouter.get('/', async (_req, res, next) => {
  try {
    const items = await ServiceModel.find({ active: true }).sort({ order: 1 }).lean()
    res.json({ data: items })
  } catch (err) { next(err) }
})

servicesRouter.get('/:id', async (req, res, next) => {
  try {
    const item = await ServiceModel.findOne({ serviceId: req.params['id'], active: true }).lean()
    if (!item) throw new NotFoundError('Service')
    res.json({ data: item })
  } catch (err) { next(err) }
})

servicesRouter.post('/', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const item = await ServiceModel.create(req.body)
    res.status(201).json({ data: item.toObject() })
  } catch (err) { next(err) }
})

servicesRouter.patch('/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const item = await ServiceModel.findOneAndUpdate(
      { serviceId: req.params['id'] },
      { $set: req.body },
      { new: true }
    )
    if (!item) throw new NotFoundError('Service')
    res.json({ data: item })
  } catch (err) { next(err) }
})

servicesRouter.delete('/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const result = await ServiceModel.deleteOne({ serviceId: req.params['id'] })
    if (result.deletedCount === 0) throw new NotFoundError('Service')
    res.status(204).end()
  } catch (err) { next(err) }
})
