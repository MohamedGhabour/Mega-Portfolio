import { Router } from 'express'
import { z } from 'zod'
import { SkillModel } from './skills.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { NotFoundError } from '../../shared/errors/app-error'
import { auditService } from '../audit/audit.service'

const localizedSchema = z.object({ en: z.string().default(''), ar: z.string().default('') })

const skillSchema = z.object({
  name: localizedSchema,
  category: localizedSchema,
  proficiency: z.number().int().min(1).max(5),
  iconUrl: z.string().optional(),
  yearsOfExperience: z.number().optional(),
  order: z.number().default(0),
})

export const skillsRouter: ReturnType<typeof Router> = Router()

skillsRouter.get('/', async (_req, res, next) => {
  try {
    const skills = await SkillModel.find().sort({ order: 1 }).lean()
    res.json({ data: skills })
  } catch (err) { next(err) }
})

skillsRouter.get('/:id', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const skill = await SkillModel.findById(String(req.params['id'])).lean()
    if (!skill) throw new NotFoundError('Skill')
    res.json({ data: skill })
  } catch (err) { next(err) }
})

skillsRouter.post('/', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const dto = skillSchema.parse(req.body)
    const skill = await SkillModel.create(dto)
    void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: 'create', resource: 'skill', resourceId: String(skill._id) })
    res.status(201).json({ data: skill.toObject() })
  } catch (err) { next(err) }
})

skillsRouter.patch('/:id', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const dto = skillSchema.partial().parse(req.body)
    const skill = await SkillModel.findByIdAndUpdate(
      String(req.params['id']),
      { $set: dto },
      { new: true, runValidators: true }
    )
    if (!skill) throw new NotFoundError('Skill')
    res.json({ data: skill })
  } catch (err) { next(err) }
})

skillsRouter.put('/:id', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const dto = skillSchema.partial().parse(req.body)
    const skill = await SkillModel.findByIdAndUpdate(
      String(req.params['id']),
      { $set: dto },
      { new: true, runValidators: true }
    )
    if (!skill) throw new NotFoundError('Skill')
    res.json({ data: skill })
  } catch (err) { next(err) }
})

skillsRouter.delete('/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const id = String(req.params['id'])
    const result = await SkillModel.deleteOne({ _id: id })
    if (result.deletedCount === 0) throw new NotFoundError('Skill')
    void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: 'delete', resource: 'skill', resourceId: id })
    res.status(204).end()
  } catch (err) { next(err) }
})

skillsRouter.put('/reorder', requireAuth, requireRole(['super_admin', 'editor']), async (req, res, next) => {
  try {
    const { order } = req.body as { order: Array<{ id: string; order: number }> }
    await Promise.all(
      order.map(({ id, order: o }) => SkillModel.updateOne({ _id: id }, { $set: { order: o } }))
    )
    res.json({ data: { message: 'Reordered' } })
  } catch (err) { next(err) }
})
