import type { LocalizedField } from './project'

export interface IService {
  id: string
  title: LocalizedField
  description: LocalizedField
  priceRange?: LocalizedField
  duration?: string
  bookingEnabled: boolean
  order: number
  createdAt: string
  updatedAt: string
}

export interface CreateServiceDTO {
  title: LocalizedField
  description?: LocalizedField
  priceRange?: LocalizedField
  duration?: string
  bookingEnabled?: boolean
  order?: number
}

export type UpdateServiceDTO = Partial<CreateServiceDTO>
