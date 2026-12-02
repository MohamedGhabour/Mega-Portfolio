import { apiClient } from './client'
import { experiences } from '@/data/experience'
import type { Experience } from '@/data/experience'

interface ApiExperience {
  id: string
  company: string
  role: { en: string; ar: string }
  description: { en: string; ar: string }
  technologies: string[]
  startDate: string
  endDate?: string
  companyUrl?: string
}

interface ApiListResponse {
  data: ApiExperience[]
}

function toStaticShape(e: ApiExperience): Experience {
  const base: Experience = {
    id: e.id,
    company: { en: e.company, ar: e.company },
    role: e.role,
    description: e.description ?? { en: '', ar: '' },
    highlights: { en: e.technologies ?? [], ar: e.technologies ?? [] },
    startDate: e.startDate,
    current: !e.endDate,
    type: 'full-time',
    location: { en: '', ar: '' },
    remote: false,
  }
  if (e.endDate) base.endDate = e.endDate
  return base
}

export async function getAllExperiences(): Promise<Experience[]> {
  try {
    const res = await apiClient.get<ApiListResponse>('/api/v1/experience?limit=50', {
      next: { revalidate: 300 },
    })
    return res.data.map(toStaticShape)
  } catch {
    return experiences
  }
}
