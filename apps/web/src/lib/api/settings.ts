import { apiClient } from './client'

const API_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000'

export interface HeroPortrait {
  src: string
  width: number
  height: number
}

export interface SiteTheme {
  accent: string
  text: string
  background: string
  muted: string
  surface: string
}

export const DEFAULT_THEME: SiteTheme = {
  accent: '#ff4829',
  text: '#171412',
  background: '#f6f4f0',
  muted: '#77716e',
  surface: '#efe9df',
}

const HEX = /^#[0-9a-fA-F]{6}$/

export async function getSiteTheme(): Promise<SiteTheme> {
  try {
    const res = await apiClient.get<{ data: Partial<SiteTheme> }>('/api/v1/settings/theme', { next: { revalidate: 60 } })
    const out = { ...DEFAULT_THEME }
    for (const k of Object.keys(out) as (keyof SiteTheme)[]) {
      const v = res.data[k]
      if (typeof v === 'string' && HEX.test(v)) out[k] = v
    }
    return out
  } catch {
    return DEFAULT_THEME
  }
}

// Values are validated hex, so interpolating them into CSS is safe
export function themeToCss(t: SiteTheme): string {
  return `html:root, html.dark {
  --site-accent: ${t.accent};
  --site-text: ${t.text};
  --site-background: ${t.background};
  --site-muted: ${t.muted};
  --site-surface: ${t.surface};
  --color-background: ${t.background};
  --color-foreground: ${t.text};
  --color-muted: ${t.surface};
  --color-muted-foreground: ${t.muted};
  --color-border: color-mix(in oklch, ${t.text} 14%, ${t.background});
  --color-input: color-mix(in oklch, ${t.text} 14%, ${t.background});
  --color-primary: ${t.accent};
  --color-primary-foreground: #ffffff;
  --color-primary-hover: color-mix(in oklch, ${t.accent} 85%, black);
  --color-accent: ${t.accent};
  --color-accent-foreground: #ffffff;
  --color-secondary: ${t.surface};
  --color-secondary-foreground: ${t.text};
  --color-card: color-mix(in oklch, ${t.surface} 50%, ${t.background});
  --color-card-foreground: ${t.text};
  --color-ring: ${t.accent};
  color-scheme: light;
}`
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
