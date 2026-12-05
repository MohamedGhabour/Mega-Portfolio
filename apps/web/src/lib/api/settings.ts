import { apiClient } from './client'

const API_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000'

export interface HeroPortrait {
  src: string
  width: number
  height: number
}

export async function getHeroPortrait(): Promise<HeroPortrait | null> {
  try {
    const res = await apiClient.get<{ data: { portrait: { path: string; width: number; height: number } | null } }>(
      '/api/v1/settings/hero',
      { next: { revalidate: 60 } }
    )
    const p = res.data.portrait
    return p ? { src: `${API_URL}${p.path}`, width: p.width, height: p.height } : null
  } catch {
    return null
  }
}
