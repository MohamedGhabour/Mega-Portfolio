import { Router } from 'express'
import { ExperienceModel } from './experience.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { NotFoundError } from '../../shared/errors/app-error'

export const experienceRouter: ReturnType<typeof Router> = Router()

experienceRouter.get('/', async (_req, res, next) => {
  try {
    const items = await ExperienceModel.find().sort({ order: 1, startDate: -1 }).lean()
    res.json({ data: items })
  } catch (err) { next(err) }
})

experienceRouter.post('/', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const item = await ExperienceModel.create(req.body)
    res.status(201).json({ data: item.toObject() })
  } catch (err) { next(err) }
})

experienceRouter.patch('/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const item = await ExperienceModel.findByIdAndUpdate(
      req.params['id'],
      { $set: req.body },
      { new: true, runValidators: true }
    )
    if (!item) throw new NotFoundError('Experience')
    res.json({ data: item })
  } catch (err) { next(err) }
})

experienceRouter.delete('/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const result = await ExperienceModel.deleteOne({ _id: req.params['id'] })
    if (result.deletedCount === 0) throw new NotFoundError('Experience')
    res.status(204).end()
  } catch (err) { next(err) }
})
