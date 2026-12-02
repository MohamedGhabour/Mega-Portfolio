import { Router } from 'express'
import { blogController } from './blog.controller'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'

export const blogRouter: ReturnType<typeof Router> = Router()

// Public
blogRouter.get('/', blogController.list)
blogRouter.get('/slugs', blogController.getSlugs)

// Admin only — must be before /:slug
blogRouter.get('/admin/:id', requireAuth, requireRole(['super_admin', 'editor']), blogController.getById)

blogRouter.get('/:slug', blogController.getBySlug)

// Admin only
blogRouter.post('/', requireAuth, requireRole(['super_admin', 'editor']), blogController.create)
blogRouter.put('/:id', requireAuth, requireRole(['super_admin', 'editor']), blogController.update)
blogRouter.patch('/:id', requireAuth, requireRole(['super_admin', 'editor']), blogController.update)
blogRouter.post('/:id/publish', requireAuth, requireRole(['super_admin', 'editor']), blogController.setStatus)
blogRouter.post('/:id/unpublish', requireAuth, requireRole(['super_admin', 'editor']), (req, res, next) => {
  req.body = { status: 'draft' }
  return blogController.setStatus(req, res, next)
})
blogRouter.delete('/:id', requireAuth, requireRole(['super_admin']), blogController.delete)
