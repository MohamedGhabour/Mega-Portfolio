import { z } from 'zod'

const localizedField = z.object({
  en: z.string().min(1).max(2000),
  ar: z.string().min(1).max(2000),
})

export const createProjectSchema = z.object({
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/).optional(),
  title: localizedField,
  summary: localizedField,
  description: localizedField,
  coverImage: z.string().url().optional(),
  images: z.array(z.string().url()).default([]),
  tags: z.array(z.string().min(1)).default([]),
  category: z.enum(['web', 'mobile', 'api', 'design', 'other']).default('web'),
  year: z.number().int().min(2000).max(2100),
  liveUrl: z.string().url().optional(),
  githubUrl: z.string().url().optional(),
  featured: z.boolean().default(false),
  order: z.number().int().default(0),
})

export const updateProjectSchema = createProjectSchema.partial()

export const publishProjectSchema = z.object({
  status: z.enum(['published', 'draft', 'archived']),
})

export const projectQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  category: z.enum(['web', 'mobile', 'api', 'design', 'other']).optional(),
  featured: z.coerce.boolean().optional(),
})

export type CreateProjectDTO = z.infer<typeof createProjectSchema>
export type UpdateProjectDTO = z.infer<typeof updateProjectSchema>
export type ProjectQuery = z.infer<typeof projectQuerySchema>
