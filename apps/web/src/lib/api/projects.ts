import { apiClient } from './client'
import { projects, getFeaturedProjects as getStaticFeatured } from '@/data/projects'
import type { Project } from '@/data/projects'

interface ApiProject {
  id: string
  slug: string
  title: { en: string; ar: string }
  description: { en: string; ar: string }
  technologies: string[]
  liveUrl?: string
  sourceUrl?: string
  status: string
  coverImage?: { url: string }
}

interface ApiProjectsResponse {
  data: ApiProject[]
}

interface ApiProjectResponse {
  data: ApiProject
}

function toStaticShape(p: ApiProject): Project {
  const base: Project = {
    slug: p.slug,
    title: p.title,
    summary: p.description ?? { en: '', ar: '' },
    description: p.description ?? { en: '', ar: '' },
    image: p.coverImage?.url ?? '',
    tags: p.technologies ?? [],
    category: 'web',
    status: (p.status === 'published' ? 'completed' : 'archived') as Project['status'],
    year: new Date().getFullYear(),
    featured: true,
  }
  if (p.liveUrl) base.liveUrl = p.liveUrl
  if (p.sourceUrl) base.githubUrl = p.sourceUrl
  return base
}

export async function getAllProjects(): Promise<Project[]> {
  try {
    const res = await apiClient.get<ApiProjectsResponse>('/api/v1/projects?limit=100', {
      next: { revalidate: 60 },
    })
    return res.data.map(toStaticShape)
  } catch {
    return projects
  }
}

export async function getProjectBySlug(slug: string): Promise<Project | undefined> {
  try {
    const res = await apiClient.get<ApiProjectResponse>(`/api/v1/projects/slug/${slug}`, {
      next: { revalidate: 60 },
    })
    return toStaticShape(res.data)
  } catch {
    return projects.find((p) => p.slug === slug)
  }
}

export async function getFeaturedProjects(): Promise<Project[]> {
  try {
    const all = await getAllProjects()
    return all.filter((p) => p.status !== 'archived').slice(0, 3)
  } catch {
    return getStaticFeatured()
  }
}
