import { Router } from 'express'
import { projectsController } from './projects.controller'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'

export const projectsRouter: ReturnType<typeof Router> = Router()

// Public
projectsRouter.get('/', projectsController.list)
projectsRouter.get('/:slug', projectsController.getBySlug)

// Admin
projectsRouter.post('/', requireAuth, requireRole(['super_admin', 'editor']), projectsController.create)
projectsRouter.put('/:id', requireAuth, requireRole(['super_admin', 'editor']), projectsController.update)
projectsRouter.post('/:id/publish', requireAuth, requireRole(['super_admin', 'editor']), projectsController.setStatus)
projectsRouter.post('/:id/unpublish', requireAuth, requireRole(['super_admin', 'editor']), (req, res, next) => {
  req.body = { status: 'draft' }
  return projectsController.setStatus(req, res, next)
})
projectsRouter.delete('/:id', requireAuth, requireRole(['super_admin']), projectsController.delete)
