import { Router } from 'express'
import { SkillCategoryModel } from './skills.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { NotFoundError } from '../../shared/errors/app-error'

export const skillsRouter: ReturnType<typeof Router> = Router()

skillsRouter.get('/', async (_req, res, next) => {
  try {
    const categories = await SkillCategoryModel.find().sort({ order: 1 }).lean()
    res.json({ data: categories })
  } catch (err) { next(err) }
})

skillsRouter.put('/', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const { categories } = req.body as { categories: unknown[] }
    await SkillCategoryModel.deleteMany({})
    const created = await SkillCategoryModel.insertMany(categories as Parameters<typeof SkillCategoryModel.insertMany>[0])
    res.json({ data: created })
  } catch (err) { next(err) }
})

skillsRouter.patch('/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const category = await SkillCategoryModel.findOneAndUpdate(
      { id: req.params['id'] },
      { $set: req.body },
      { new: true }
    )
    if (!category) throw new NotFoundError('Skill category')
    res.json({ data: category })
  } catch (err) { next(err) }
})
