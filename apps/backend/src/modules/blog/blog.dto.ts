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

export const createBlogPostSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  title: localizedField,
  summary: localizedField.optional(),
  content: localizedField.optional(),
  coverImage: mediaAssetEmbedSchema.optional(),
  tags: z.array(z.string().min(1)).default([]),
  readingTime: z.number().int().min(1).optional(),
  status: z.enum(['draft', 'published']).default('draft'),
  seo: z.object({
    title: localizedField.optional(),
    description: localizedField.optional(),
  }).optional(),
})

export const updateBlogPostSchema = createBlogPostSchema.partial()

export const blogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  status: z.enum(['draft', 'published']).optional(),
  tag: z.string().optional(),
})

export type CreateBlogPostDTO = z.infer<typeof createBlogPostSchema>
export type UpdateBlogPostDTO = z.infer<typeof updateBlogPostSchema>
export type BlogQuery = z.infer<typeof blogQuerySchema>
