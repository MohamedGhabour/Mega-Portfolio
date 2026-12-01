import { Router } from 'express'
import { projectsController } from './projects.controller'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'

export const projectsRouter: ReturnType<typeof Router> = Router()

// Public
projectsRouter.get('/', projectsController.list)
projectsRouter.get('/:slug', projectsController.getBySlug)

// Admin only
projectsRouter.post('/', requireAuth, requireRole(['super_admin']), projectsController.create)
projectsRouter.patch('/:slug', requireAuth, requireRole(['super_admin']), projectsController.update)
projectsRouter.patch('/:slug/status', requireAuth, requireRole(['super_admin']), projectsController.setStatus)
projectsRouter.delete('/:slug', requireAuth, requireRole(['super_admin']), projectsController.delete)
