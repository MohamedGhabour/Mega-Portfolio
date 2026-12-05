import express, { Router } from 'express'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { SettingModel } from './settings.model'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'
import { detectMimeType } from '../../shared/utils/magic-bytes'
import { ValidationError, NotFoundError } from '../../shared/errors/app-error'

const HERO_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

interface HeroPortrait {
  data: string
  mimeType: string
  width: number
  height: number
  version: number
}

async function getSetting<T>(key: string, defaultValue: T): Promise<T> {
  const doc = await SettingModel.findOne({ key }).lean()
  return (doc?.value as T) ?? defaultValue
}

async function setSetting(key: string, value: unknown): Promise<void> {
  await SettingModel.findOneAndUpdate({ key }, { $set: { value } }, { upsert: true, new: true })
}

export const settingsRouter: ReturnType<typeof Router> = Router()

// ─── Social Links ─────────────────────────────────────────────────────────────

settingsRouter.get('/social', async (_req, res, next) => {
  try {
    const links = await getSetting('socialLinks', [])
    res.json({ data: links })
  } catch (err) { next(err) }
})

settingsRouter.put('/social', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const links = z.array(z.object({
      id: z.string().default(() => uuidv4()),
      platform: z.string(),
      url: z.string().url(),
      label: z.object({ en: z.string(), ar: z.string() }),
      visible: z.boolean().default(true),
      order: z.number().default(0),
    })).parse(req.body)
    await setSetting('socialLinks', links)
    res.json({ data: links })
  } catch (err) { next(err) }
})

// ─── Theme Colors ─────────────────────────────────────────────────────────────

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex color like #ff4829')
const themeSchema = z.object({
  accent: hex,
  text: hex,
  background: hex,
  muted: hex,
  surface: hex,
})
const DEFAULT_THEME: z.infer<typeof themeSchema> = {
  accent: '#ff4829',
  text: '#171412',
  background: '#f6f4f0',
  muted: '#77716e',
  surface: '#efe9df',
}

settingsRouter.get('/theme', async (_req, res, next) => {
  try {
    const theme = await getSetting('theme', DEFAULT_THEME)
    res.json({ data: { ...DEFAULT_THEME, ...theme } })
  } catch (err) { next(err) }
})

settingsRouter.put('/theme', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const theme = themeSchema.parse(req.body)
    await setSetting('theme', theme)
    res.json({ data: theme })
  } catch (err) { next(err) }
})

// ─── Hero Portrait ────────────────────────────────────────────────────────────

settingsRouter.get('/hero', async (_req, res, next) => {
  try {
    const portrait = await getSetting<HeroPortrait | null>('heroPortrait', null)
    res.json({
      data: {
        portrait: portrait
          ? { path: `/api/v1/settings/hero/portrait?v=${portrait.version}`, width: portrait.width, height: portrait.height }
          : null,
      },
    })
  } catch (err) { next(err) }
})

settingsRouter.get('/hero/portrait', async (_req, res, next) => {
  try {
    const portrait = await getSetting<HeroPortrait | null>('heroPortrait', null)
    if (!portrait) throw new NotFoundError('Hero portrait')
    res.setHeader('Content-Type', portrait.mimeType)
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
    res.send(Buffer.from(portrait.data, 'base64'))
  } catch (err) { next(err) }
})

settingsRouter.put(
  '/hero/portrait',
  requireAuth,
  requireRole(['super_admin']),
  express.raw({ type: HERO_IMAGE_TYPES, limit: '3mb' }),
  async (req, res, next) => {
    try {
      const body = req.body as unknown
      if (!Buffer.isBuffer(body) || body.length === 0) throw new ValidationError('Image body required (jpeg, png, webp or avif, max 3MB)')
      const detected = detectMimeType(body.subarray(0, 32))
      if (!detected || !HERO_IMAGE_TYPES.includes(detected)) throw new ValidationError('File is not a supported image')
      const { width, height } = z.object({
        width: z.coerce.number().int().positive().max(10000),
        height: z.coerce.number().int().positive().max(10000),
      }).parse(req.query)
      const portrait: HeroPortrait = { data: body.toString('base64'), mimeType: detected, width, height, version: Date.now() }
      await setSetting('heroPortrait', portrait)
      res.json({ data: { path: `/api/v1/settings/hero/portrait?v=${portrait.version}`, width, height } })
    } catch (err) { next(err) }
  }
)

settingsRouter.delete('/hero/portrait', requireAuth, requireRole(['super_admin']), async (_req, res, next) => {
  try {
    await SettingModel.deleteOne({ key: 'heroPortrait' })
    res.status(204).end()
  } catch (err) { next(err) }
})

// ─── Working Hours ────────────────────────────────────────────────────────────

settingsRouter.get('/working-hours', requireAuth, requireRole(['super_admin', 'editor']), async (_req, res, next) => {
  try {
    const hours = await getSetting('workingHours', { timezone: 'Africa/Cairo', schedule: [] })
    res.json({ data: hours })
  } catch (err) { next(err) }
})

settingsRouter.put('/working-hours', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const schema = z.object({
      timezone: z.string(),
      schedule: z.array(z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        enabled: z.boolean(),
        slots: z.array(z.object({ start: z.string(), end: z.string() })),
      })),
    })
    const data = schema.parse(req.body)
    await setSetting('workingHours', data)
    res.json({ data })
  } catch (err) { next(err) }
})

// ─── Blocked Dates ────────────────────────────────────────────────────────────

settingsRouter.get('/blocked-dates', requireAuth, requireRole(['super_admin', 'editor']), async (_req, res, next) => {
  try {
    const dates = await getSetting<Array<{ id: string; date: string; reason?: string }>>('blockedDates', [])
    res.json({ data: dates })
  } catch (err) { next(err) }
})

settingsRouter.post('/blocked-dates', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const { date, reason } = z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      reason: z.string().optional(),
    }).parse(req.body)

    const existing = await getSetting<Array<{ id: string; date: string; reason?: string }>>('blockedDates', [])
    const newEntry = { id: uuidv4(), date, reason }
    const updated = [...existing, newEntry]
    await setSetting('blockedDates', updated)
    res.status(201).json({ data: newEntry })
  } catch (err) { next(err) }
})

settingsRouter.delete('/blocked-dates/:id', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const id = String(req.params['id'])
    const existing = await getSetting<Array<{ id: string; date: string }>>('blockedDates', [])
    const updated = existing.filter((d) => d.id !== id)
    await setSetting('blockedDates', updated)
    res.status(204).end()
  } catch (err) { next(err) }
})

// ─── SEO ──────────────────────────────────────────────────────────────────────

settingsRouter.get('/seo', requireAuth, requireRole(['super_admin']), async (_req, res, next) => {
  try {
    const seo = await getSetting('seo', {})
    res.json({ data: seo })
  } catch (err) { next(err) }
})

settingsRouter.put('/seo', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    await setSetting('seo', req.body)
    res.json({ data: req.body })
  } catch (err) { next(err) }
})

settingsRouter.get('/seo/pages', requireAuth, requireRole(['super_admin']), async (_req, res, next) => {
  try {
    const pages = await getSetting('seoPages', {})
    res.json({ data: pages })
  } catch (err) { next(err) }
})

settingsRouter.put('/seo/pages/:pageKey', requireAuth, requireRole(['super_admin']), async (req, res, next) => {
  try {
    const pageKey = String(req.params['pageKey'])
    const existing = await getSetting<Record<string, unknown>>('seoPages', {})
    const updated = { ...existing, [pageKey]: req.body }
    await setSetting('seoPages', updated)
    res.json({ data: updated[pageKey] })
  } catch (err) { next(err) }
})
