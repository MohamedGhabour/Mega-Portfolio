import type { MediaAssetEmbed } from './media'

export type ProjectStatus = 'draft' | 'published'

export interface LocalizedField {
  en: string
  ar: string
}

export interface IProject {
  id: string
  slug: string
  title: LocalizedField
  description: LocalizedField
  content: LocalizedField
  coverImage?: MediaAssetEmbed
  galleryImages: MediaAssetEmbed[]
  technologies: string[]
  liveUrl?: string
  sourceUrl?: string
  startDate?: string
  endDate?: string
  status: ProjectStatus
  publishedAt?: string
  seo?: { title?: LocalizedField; description?: LocalizedField }
  deletedAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateProjectDTO {
  title: LocalizedField
  description?: LocalizedField
  content?: LocalizedField
  coverImage?: MediaAssetEmbed
  galleryImages?: MediaAssetEmbed[]
  technologies?: string[]
  liveUrl?: string
  sourceUrl?: string
  startDate?: string
  endDate?: string
  status?: ProjectStatus
  slug?: string
  seo?: { title?: LocalizedField; description?: LocalizedField }
}

export type UpdateProjectDTO = Partial<CreateProjectDTO>
