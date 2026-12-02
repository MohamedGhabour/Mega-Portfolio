import { Router } from 'express'
import { z } from 'zod'
import { ExperienceModel } from './experience.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { NotFoundError } from '../../shared/errors/app-error'
import { auditService } from '../audit/audit.service'

const localizedSchema = z.object({ en: z.string().default(''), ar: z.string().default('') })

const experienceSchema = z.object({
  company: localizedSchema,
  role: localizedSchema,
  description: localizedSchema.optional(),
  technologies: z.array(z.string()).default([]),
  startDate: z.string().regex(/^\d{4}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  companyUrl: z.string().url().optional().or(z.literal('')),
  logoUrl: z.string().optional(),
  order: z.number().default(0),
})

export const experienceRouter: ReturnType<typeof Router> = Router()

experienceRouter.get('/', async (_req, res, next) => {
  try {
    const items = await ExperienceModel.find().sort({ order: 1, startDate: -1 }).lean()
    res.json({ data: items })
  } catch (err) { next(err) }
})

experienceRouter.get('/:id', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const item = await ExperienceModel.findById(String(req.params['id'])).lean()
    if (!item) throw new NotFoundError('Experience')
    res.json({ data: item })
  } catch (err) { next(err) }
})

experienceRouter.post('/', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const dto = experienceSchema.parse(req.body)
    const item = await ExperienceModel.create(dto)
    void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: 'create', resource: 'experience', resourceId: String(item._id) })
    res.status(201).json({ data: item.toObject() })
  } catch (err) { next(err) }
})

experienceRouter.patch('/:id', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const dto = experienceSchema.partial().parse(req.body)
    const item = await ExperienceModel.findByIdAndUpdate(
      String(req.params['id']),
      { $set: dto },
      { new: true, runValidators: true }
    )
    if (!item) throw new NotFoundError('Experience')
    res.json({ data: item })
  } catch (err) { next(err) }
})

experienceRouter.put('/:id', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const dto = experienceSchema.partial().parse(req.body)
    const item = await ExperienceModel.findByIdAndUpdate(
      String(req.params['id']),
      { $set: dto },
      { new: true, runValidators: true }
    )
    if (!item) throw new NotFoundError('Experience')
    res.json({ data: item })
  } catch (err) { next(err) }
})

experienceRouter.delete('/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const id = String(req.params['id'])
    const result = await ExperienceModel.deleteOne({ _id: id })
    if (result.deletedCount === 0) throw new NotFoundError('Experience')
    void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: 'delete', resource: 'experience', resourceId: id })
    res.status(204).end()
  } catch (err) { next(err) }
})
