import { z } from 'zod'

const localizedField = z.object({
  en: z.string().default(''),
  ar: z.string().default(''),
})

const mediaAssetEmbedSchema = z.object({
  id: z.string().optional(),
  url: z.string().url(),
  alt: z.string().default(''),
  mimeType: z.string().optional(),
})

const seoSchema = z.object({
  title: localizedField.optional(),
  description: localizedField.optional(),
}).optional()

export const createProjectSchema = z.object({
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/).optional(),
  title: localizedField,
  summary: localizedField,
  content: localizedField.optional(),
  technologies: z.array(z.string().min(1)).default([]),
  liveUrl: z.string().url().optional().or(z.literal('')),
  sourceUrl: z.string().url().optional().or(z.literal('')),
  coverImage: mediaAssetEmbedSchema.optional(),
  galleryImages: z.array(mediaAssetEmbedSchema).default([]),
  startDate: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  status: z.enum(['draft', 'published']).default('draft'),
  seo: seoSchema,
})

export const updateProjectSchema = createProjectSchema.partial()

export const publishProjectSchema = z.object({
  status: z.enum(['published', 'draft']),
})

export const projectQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  status: z.enum(['draft', 'published']).optional(),
  sort: z.string().optional(),
})

export type CreateProjectDTO = z.infer<typeof createProjectSchema>
export type UpdateProjectDTO = z.infer<typeof updateProjectSchema>
export type ProjectQuery = z.infer<typeof projectQuerySchema>
