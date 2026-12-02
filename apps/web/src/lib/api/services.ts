import { apiClient } from './client'
import { services } from '@/data/services'
import type { Service } from '@/data/services'

interface ApiService {
  id: string
  title: { en: string; ar: string }
  description: { en: string; ar: string }
  priceRange?: { en: string; ar: string }
  bookingEnabled: boolean
  order: number
}

interface ApiListResponse {
  data: ApiService[]
}

function toStaticShape(s: ApiService): Service {
  const priceMatch = s.priceRange?.en?.match(/\d+/)
  return {
    id: s.id,
    title: s.title,
    description: s.description,
    features: { en: [], ar: [] },
    startingPrice: priceMatch ? parseInt(priceMatch[0], 10) : 0,
    currency: 'USD',
    deliveryDays: 7,
    icon: '💼',
  }
}

export async function getAllServices(): Promise<Service[]> {
  try {
    const res = await apiClient.get<ApiListResponse>('/api/v1/services?limit=50', {
      next: { revalidate: 300 },
    })
    return res.data.map(toStaticShape)
  } catch {
    return services
  }
}
