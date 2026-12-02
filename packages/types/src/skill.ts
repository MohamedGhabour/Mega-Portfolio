import type { LocalizedField } from './project'

export interface ISkill {
  id: string
  name: LocalizedField
  category: LocalizedField
  proficiency: 1 | 2 | 3 | 4 | 5
  iconUrl?: string
  yearsOfExperience?: number
  order: number
  createdAt: string
  updatedAt: string
}

export interface CreateSkillDTO {
  name: LocalizedField
  category: LocalizedField
  proficiency: 1 | 2 | 3 | 4 | 5
  iconUrl?: string
  yearsOfExperience?: number
  order?: number
}

export type UpdateSkillDTO = Partial<CreateSkillDTO>
