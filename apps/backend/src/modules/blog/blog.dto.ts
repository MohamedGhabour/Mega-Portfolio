import { z } from 'zod'

const localizedField = z.object({
  en: z.string().min(1).max(100000),
  ar: z.string().min(1).max(100000),
})

export const createBlogPostSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  title: localizedField,
  excerpt: z.object({ en: z.string().max(500), ar: z.string().max(500) }),
  content: localizedField,
  coverImage: z.string().url().optional(),
  tags: z.array(z.string().min(1)).default([]),
  featured: z.boolean().default(false),
  readingTime: z.number().int().min(1).default(5),
})

export const updateBlogPostSchema = createBlogPostSchema.partial()

export const blogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  tag: z.string().optional(),
  featured: z.coerce.boolean().optional(),
})

export type CreateBlogPostDTO = z.infer<typeof createBlogPostSchema>
export type UpdateBlogPostDTO = z.infer<typeof updateBlogPostSchema>
export type BlogQuery = z.infer<typeof blogQuerySchema>
