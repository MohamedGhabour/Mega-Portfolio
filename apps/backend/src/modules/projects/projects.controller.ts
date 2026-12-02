import { Request, Response, NextFunction } from 'express'
import { projectsService } from './projects.service'
import {
  createProjectSchema,
  updateProjectSchema,
  publishProjectSchema,
  projectQuerySchema,
} from './projects.dto'

export const projectsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const query = projectQuerySchema.parse(req.query)
      const isAdmin = req.user?.role === 'super_admin' || req.user?.role === 'editor'
      const result = isAdmin
        ? await projectsService.list(query)
        : await projectsService.getPublished(query)
      res.json(result)
    } catch (err) { next(err) }
  },

  async getBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const project = await projectsService.getBySlug(String(req.params['slug']))
      res.json({ data: project })
    } catch (err) { next(err) }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const dto = createProjectSchema.parse(req.body)
      const project = await projectsService.create(dto)
      res.status(201).json({ data: project })
    } catch (err) { next(err) }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const dto = updateProjectSchema.parse(req.body)
      const project = await projectsService.update(String(req.params['id']), dto)
      res.json({ data: project })
    } catch (err) { next(err) }
  },

  async setStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = publishProjectSchema.parse(req.body)
      const project = await projectsService.setStatus(String(req.params['id']), status)
      res.json({ data: project })
    } catch (err) { next(err) }
  },

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await projectsService.delete(String(req.params['id']))
      res.status(204).end()
    } catch (err) { next(err) }
  },
}
