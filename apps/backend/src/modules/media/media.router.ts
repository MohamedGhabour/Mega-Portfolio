import { Router } from 'express'
import { z } from 'zod'
import { mediaService } from './media.service'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { rateLimiter } from '../../shared/middleware/rate-limiter'

const presignSchema = z.object({
  mimeType: z.string().min(1),
  fileSize: z.number().int().positive(),
  folder: z.enum(['projects', 'blog', 'avatars', 'uploads']).optional().default('uploads'),
})

export const mediaRouter: ReturnType<typeof Router> = Router()

mediaRouter.post(
  '/presign',
  requireAuth,
  requireRole(['super_admin']),
  rateLimiter.upload,
  async (req, res, next) => {
    try {
      const dto = presignSchema.parse(req.body)
      const result = await mediaService.getPresignedUploadUrl(dto)
      res.json({ data: result })
    } catch (err) {
      next(err)
    }
  }
)

mediaRouter.delete(
  '/object',
  requireAuth,
  requireRole(['super_admin']),
  async (req, res, next) => {
    try {
      const { key } = req.body as { key: string }
      await mediaService.deleteObject(key)
      res.status(204).end()
    } catch (err) {
      next(err)
    }
  }
)
