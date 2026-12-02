import { apiClient } from './client'
import { blogPosts, getFeaturedPosts as getStaticFeatured } from '@/data/blog'
import type { BlogPost } from '@/data/blog'

interface ApiBlogPost {
  id: string
  slug: string
  title: { en: string; ar: string }
  summary?: { en: string; ar: string }
  tags: string[]
  publishedAt?: string
  readingTime?: number
  status: string
  coverImage?: { url: string }
}

interface ApiListResponse {
  data: ApiBlogPost[]
}

interface ApiSingleResponse {
  data: ApiBlogPost
}

function toStaticShape(p: ApiBlogPost): BlogPost {
  return {
    slug: p.slug,
    title: p.title,
    excerpt: p.summary ?? { en: '', ar: '' },
    tags: p.tags ?? [],
    publishedAt: p.publishedAt ?? new Date().toISOString().slice(0, 10),
    readingTime: p.readingTime ?? 5,
    coverImage: p.coverImage?.url ?? '',
    featured: true,
  }
}

export async function getAllPosts(): Promise<BlogPost[]> {
  try {
    const res = await apiClient.get<ApiListResponse>('/api/v1/blog?limit=100&status=published', {
      next: { revalidate: 60 },
    })
    return res.data.map(toStaticShape)
  } catch {
    return blogPosts
  }
}

export async function getPostBySlug(slug: string): Promise<BlogPost | undefined> {
  try {
    const res = await apiClient.get<ApiSingleResponse>(`/api/v1/blog/slug/${slug}`, {
      next: { revalidate: 60 },
    })
    return toStaticShape(res.data)
  } catch {
    return blogPosts.find((p) => p.slug === slug)
  }
}

export async function getFeaturedPosts(): Promise<BlogPost[]> {
  try {
    const all = await getAllPosts()
    return all.slice(0, 2)
  } catch {
    return getStaticFeatured()
  }
}
