import express, { Router } from 'express'
import { z } from 'zod'
import { SiteImageModel, SITE_IMAGE_SLOTS, type SiteImageSlot } from './site-images.model'
import { SettingModel } from '../settings/settings.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { detectMimeType } from '../../shared/utils/magic-bytes'
import { ValidationError, NotFoundError } from '../../shared/errors/app-error'
import { auditService } from '../audit/audit.service'

// What each slot accepts; the admin converts to exactly this before upload
const SLOT_RULES: Record<SiteImageSlot, { mimeTypes: string[]; maxW: number; maxH: number }> = {
  logo: { mimeTypes: ['image/webp'], maxW: 1200, maxH: 400 },
  icon: { mimeTypes: ['image/webp'], maxW: 512, maxH: 512 },
  share: { mimeTypes: ['image/jpeg'], maxW: 1200, maxH: 630 },
  portrait: { mimeTypes: ['image/webp'], maxW: 1600, maxH: 2400 },
}

const slotSchema = z.enum(SITE_IMAGE_SLOTS)
const pathFor = (slot: string, version: number) => `/api/v1/site-images/${slot}?v=${version}`

// One-time move of the portrait stored by the earlier settings endpoint
async function migrateLegacyPortrait(): Promise<void> {
  const legacy = await SettingModel.findOne({ key: 'heroPortrait' }).lean()
  if (!legacy) return
  const v = legacy.value as { data: string; mimeType: string; width: number; height: number; version: number }
  if (!(await SiteImageModel.exists({ slot: 'portrait' }))) {
    const data = Buffer.from(v.data, 'base64')
    await SiteImageModel.create({ slot: 'portrait', data, mimeType: v.mimeType, width: v.width, height: v.height, size: data.length, version: v.version })
  }
  await SettingModel.deleteOne({ key: 'heroPortrait' })
}

export const siteImagesRouter: ReturnType<typeof Router> = Router()

siteImagesRouter.get('/', async (_req, res, next) => {
  try {
    await migrateLegacyPortrait()
    const docs = await SiteImageModel.find({}, { data: 0 }).lean()
    const out: Record<string, { path: string; width: number; height: number; size: number; mimeType: string; updatedAt: Date } | null> = {}
    for (const slot of SITE_IMAGE_SLOTS) out[slot] = null
    for (const d of docs) {
      out[d.slot] = { path: pathFor(d.slot, d.version), width: d.width, height: d.height, size: d.size, mimeType: d.mimeType, updatedAt: d.updatedAt }
    }
    res.json({ data: out })
  } catch (err) { next(err) }
})

siteImagesRouter.get('/:slot', async (req, res, next) => {
  try {
    const slot = slotSchema.parse(req.params['slot'])
    const doc = await SiteImageModel.findOne({ slot })
    if (!doc) throw new NotFoundError('Image')
    res.setHeader('Content-Type', doc.mimeType)
    res.setHeader('Content-Length', String(doc.size))
    res.setHeader('Cache-Control', req.query['v'] ? 'public, max-age=31536000, immutable' : 'public, max-age=300')
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.send(doc.data)
  } catch (err) { next(err) }
})

siteImagesRouter.put(
  '/:slot',
  requireAuth,
  requireRole(['super_admin']),
  express.raw({ type: ['image/webp', 'image/jpeg'], limit: '3mb' }),
  async (req, res, next) => {
    try {
      const slot = slotSchema.parse(req.params['slot'])
      const rules = SLOT_RULES[slot]
      const body = req.body as unknown
      if (!Buffer.isBuffer(body) || body.length === 0) throw new ValidationError('Image body required (max 3MB)')

      const detected = detectMimeType(body.subarray(0, 32))
      if (!detected || !rules.mimeTypes.includes(detected)) {
        throw new ValidationError(`The ${slot} must be ${rules.mimeTypes.join(' or ')}`)
      }
      const { width, height } = z.object({
        width: z.coerce.number().int().positive().max(rules.maxW),
        height: z.coerce.number().int().positive().max(rules.maxH),
      }).parse(req.query)

      const version = Date.now()
      await SiteImageModel.findOneAndUpdate(
        { slot },
        { $set: { data: body, mimeType: detected, width, height, size: body.length, version } },
        { upsert: true }
      )
      void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: 'site_image_update', resource: `site-image:${slot}` })
      res.json({ data: { path: pathFor(slot, version), width, height, size: body.length, mimeType: detected } })
    } catch (err) { next(err) }
  }
)

siteImagesRouter.delete('/:slot', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const slot = slotSchema.parse(req.params['slot'])
    await SiteImageModel.deleteOne({ slot })
    // The icon is generated from the logo, so it goes with it
    if (slot === 'logo') await SiteImageModel.deleteOne({ slot: 'icon' })
    void auditService.log({ actorId: req.user!.sub, actorEmail: req.user!.email, action: 'site_image_delete', resource: `site-image:${slot}` })
    res.status(204).end()
  } catch (err) { next(err) }
})
