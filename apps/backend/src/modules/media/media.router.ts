import { Router } from 'express'
import { z } from 'zod'
import { mediaService } from './media.service'
import { MediaAssetModel } from './media.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { rateLimiter } from '../../shared/middleware/rate-limiter'
import { NotFoundError, ValidationError } from '../../shared/errors/app-error'
import { paginationSchema } from '../../shared/utils/pagination'
import { validateMagicBytes } from '../../shared/utils/magic-bytes'

const presignSchema = z.object({
  filename: z.string().min(1),
  mimeType: z.string().min(1),
  fileSize: z.number().int().positive(),
  folder: z.enum(['projects', 'blog', 'avatars', 'uploads']).optional().default('uploads'),
})

const confirmSchema = z.object({
  assetId: z.string().min(1),
  key: z.string().min(1).regex(/^[a-zA-Z0-9/_.\-]+$/, 'Invalid key format'),
  filename: z.string().min(1),
  mimeType: z.string().min(1),
  size: z.number().int().positive(),
  url: z.string().url(),
  fileHeader: z.string().min(1),
})

export const mediaRouter: ReturnType<typeof Router> = Router()

// Get presigned upload URL
mediaRouter.post(
  '/upload-url',
  requireAuth,
  requireRole(['super_admin', 'editor']),
  rateLimiter.upload,
  async (req, res, next) => {
    try {
      const dto = presignSchema.parse(req.body)
      const result = await mediaService.getPresignedUploadUrl({
        mimeType: dto.mimeType,
        fileSize: dto.fileSize,
        folder: dto.folder,
      })
      res.json({ data: { ...result, assetId: result.key } })
    } catch (err) {
      next(err)
    }
  }
)

// Legacy endpoint (backward compat)
mediaRouter.post(
  '/presign',
  requireAuth,
  requireRole(['super_admin', 'editor']),
  rateLimiter.upload,
  async (req, res, next) => {
    try {
      const dto = presignSchema.parse(req.body)
      const result = await mediaService.getPresignedUploadUrl({
        mimeType: dto.mimeType,
        fileSize: dto.fileSize,
        folder: dto.folder,
      })
      res.json({ data: result })
    } catch (err) {
      next(err)
    }
  }
)

// Confirm upload — validates magic bytes then creates MediaAsset record
mediaRouter.post(
  '/confirm',
  requireAuth,
  requireRole(['super_admin', 'editor']),
  async (req, res, next) => {
    try {
      const dto = confirmSchema.parse(req.body)

      // Magic-byte MIME validation
      if (!validateMagicBytes(dto.fileHeader, dto.mimeType)) {
        throw new ValidationError('File content does not match declared MIME type')
      }

      // Path traversal protection
      if (dto.key.includes('..')) {
        throw new ValidationError('Invalid key: path traversal not allowed')
      }

      const asset = await MediaAssetModel.create({
        key: dto.key,
        filename: dto.filename,
        mimeType: dto.mimeType,
        size: dto.size,
        url: dto.url,
        uploadedBy: req.user!.sub,
        confirmedAt: new Date(),
      })
      res.json({ data: asset.toObject() })
    } catch (err) {
      next(err)
    }
  }
)

// List media assets (admin)
mediaRouter.get(
  '/',
  requireAuth,
  requireRole(['super_admin', 'editor']),
  async (req, res, next) => {
    try {
      const { page, limit } = paginationSchema.parse(req.query)
      const filter: Record<string, unknown> = { deletedAt: null }
      if (req.query['type']) {
        filter['mimeType'] = { $regex: `^${String(req.query['type'])}/` }
      }
      const [items, total] = await Promise.all([
        MediaAssetModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        MediaAssetModel.countDocuments(filter),
      ])
      res.json({ data: items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } })
    } catch (err) {
      next(err)
    }
  }
)

// Delete media asset (soft delete)
mediaRouter.delete(
  '/:id',
  requireAuth,
  requireRole(['super_admin']),
  async (req, res, next) => {
    try {
      const asset = await MediaAssetModel.findByIdAndUpdate(
        String(req.params['id']),
        { $set: { deletedAt: new Date() } },
        { new: true }
      )
      if (!asset) throw new NotFoundError('Media asset')
      // Also delete from R2
      await mediaService.deleteObject(asset.key)
      res.status(204).end()
    } catch (err) {
      next(err)
    }
  }
)

// Legacy delete by key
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
