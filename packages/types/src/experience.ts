import type { LocalizedField } from './project'

export interface IExperience {
  id: string
  company: string
  role: LocalizedField
  description: LocalizedField
  technologies: string[]
  startDate: string
  endDate?: string
  companyUrl?: string
  logoUrl?: string
  order: number
  createdAt: string
  updatedAt: string
}

export interface CreateExperienceDTO {
  company: string
  role: LocalizedField
  description?: LocalizedField
  technologies?: string[]
  startDate: string
  endDate?: string
  companyUrl?: string
  logoUrl?: string
  order?: number
}

export type UpdateExperienceDTO = Partial<CreateExperienceDTO>
