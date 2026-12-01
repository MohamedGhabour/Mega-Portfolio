import { Router } from 'express'
import { blogController } from './blog.controller'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'

export const blogRouter: ReturnType<typeof Router> = Router()

// Public
blogRouter.get('/', blogController.list)
blogRouter.get('/slugs', blogController.getSlugs)
blogRouter.get('/:slug', blogController.getBySlug)

// Admin only
blogRouter.post('/', requireAuth, requireRole(['super_admin']), blogController.create)
blogRouter.patch('/:slug', requireAuth, requireRole(['super_admin']), blogController.update)
blogRouter.patch('/:slug/status', requireAuth, requireRole(['super_admin']), blogController.setStatus)
blogRouter.delete('/:slug', requireAuth, requireRole(['super_admin']), blogController.delete)
