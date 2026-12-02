import type { MediaAssetEmbed } from './media'
import type { LocalizedField } from './project'

export type BlogPostStatus = 'draft' | 'published'

export interface IBlogPost {
  id: string
  slug: string
  title: LocalizedField
  summary?: LocalizedField
  content?: LocalizedField
  coverImage?: MediaAssetEmbed
  tags: string[]
  readingTime?: number
  status: BlogPostStatus
  publishedAt?: string
  seo?: { title?: LocalizedField; description?: LocalizedField }
  deletedAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateBlogPostDTO {
  title: LocalizedField
  summary?: LocalizedField
  content?: LocalizedField
  coverImage?: MediaAssetEmbed
  tags?: string[]
  readingTime?: number
  status?: BlogPostStatus
  slug?: string
  seo?: { title?: LocalizedField; description?: LocalizedField }
}

export type UpdateBlogPostDTO = Partial<CreateBlogPostDTO>
