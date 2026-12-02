import { apiClient } from './client'
import { skillCategories } from '@/data/skills'
import type { SkillCategory } from '@/data/skills'

interface ApiSkill {
  id: string
  name: { en: string; ar: string }
  category: { en: string; ar: string }
  proficiency: number
  iconUrl?: string
  yearsOfExperience?: number
}

interface ApiListResponse {
  data: ApiSkill[]
}

export async function getSkillCategories(): Promise<SkillCategory[]> {
  try {
    const res = await apiClient.get<ApiListResponse>('/api/v1/skills?limit=200', {
      next: { revalidate: 300 },
    })
    const grouped = res.data.reduce<Record<string, SkillCategory>>((acc, s) => {
      const catKey = s.category.en
      if (!acc[catKey]) {
        acc[catKey] = {
          id: catKey.toLowerCase().replace(/\s+/g, '-'),
          label: s.category,
          skills: [],
        }
      }
      const skill: SkillCategory['skills'][number] = {
        name: s.name.en,
        level: s.proficiency * 20,
        category: 'other',
      }
      if (s.iconUrl) skill.icon = s.iconUrl
      acc[catKey]!.skills.push(skill)
      return acc
    }, {})
    const result = Object.values(grouped)
    return result.length > 0 ? result : skillCategories
  } catch {
    return skillCategories
  }
}
