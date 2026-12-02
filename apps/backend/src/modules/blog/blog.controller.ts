import { Request, Response, NextFunction } from 'express'
import { blogService } from './blog.service'
import { createBlogPostSchema, updateBlogPostSchema, blogQuerySchema } from './blog.dto'

export const blogController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const query = blogQuerySchema.parse(req.query)
      const isAdmin = req.user?.role === 'super_admin' || req.user?.role === 'editor'
      const result = await blogService.list(query, isAdmin)
      res.json(result)
    } catch (err) { next(err) }
  },

  async getBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const isAdmin = req.user?.role === 'super_admin' || req.user?.role === 'editor'
      const post = await blogService.getBySlug(String(req.params['slug']), isAdmin)
      res.json({ data: post })
    } catch (err) { next(err) }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const post = await blogService.getById(String(req.params['id']))
      res.json({ data: post })
    } catch (err) { next(err) }
  },

  async getSlugs(_req: Request, res: Response, next: NextFunction) {
    try {
      const slugs = await blogService.getAllPublishedSlugs()
      res.json({ data: slugs })
    } catch (err) { next(err) }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const dto = createBlogPostSchema.parse(req.body)
      const post = await blogService.create(dto)
      res.status(201).json({ data: post })
    } catch (err) { next(err) }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const dto = updateBlogPostSchema.parse(req.body)
      const post = await blogService.update(String(req.params['id']), dto)
      res.json({ data: post })
    } catch (err) { next(err) }
  },

  async setStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.body as { status: 'published' | 'draft' }
      const post = await blogService.setStatus(String(req.params['id']), status)
      res.json({ data: post })
    } catch (err) { next(err) }
  },

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await blogService.delete(String(req.params['id']))
      res.status(204).end()
    } catch (err) { next(err) }
  },
}
