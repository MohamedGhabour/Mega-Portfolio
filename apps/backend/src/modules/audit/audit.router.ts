import { Router } from 'express'
import { auditService } from './audit.service'
import { paginationSchema } from '../../shared/utils/pagination'

export const auditRouter: ReturnType<typeof Router> = Router()

auditRouter.get('/', async (req, res, next) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query)
    const result = await auditService.getLogs(page, limit)
    res.json(result)
  } catch (err) { next(err) }
})
