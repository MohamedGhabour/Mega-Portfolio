import { Request, Response, NextFunction } from 'express'
import { projectsService } from './projects.service'
import { auditService } from '../audit/audit.service'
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

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const project = await projectsService.getById(String(req.params['id']))
      res.json({ data: project })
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
      void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: 'create', resource: 'project', resourceId: String(project._id) })
      res.status(201).json({ data: project })
    } catch (err) { next(err) }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const dto = updateProjectSchema.parse(req.body)
      const id = String(req.params['id'])
      const project = await projectsService.update(id, dto)
      void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: 'update', resource: 'project', resourceId: id })
      res.json({ data: project })
    } catch (err) { next(err) }
  },

  async setStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = publishProjectSchema.parse(req.body)
      const id = String(req.params['id'])
      const project = await projectsService.setStatus(id, status)
      void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: status === 'published' ? 'publish' : 'unpublish', resource: 'project', resourceId: id })
      res.json({ data: project })
    } catch (err) { next(err) }
  },

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params['id'])
      await projectsService.delete(id)
      void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: 'delete', resource: 'project', resourceId: id })
      res.status(204).end()
    } catch (err) { next(err) }
  },
}
