export interface WorkingHours {
  [day: string]: { start: string; end: string; enabled: boolean }
}

export interface BlockedDate {
  id: string
  date: string
  reason?: string
}

export interface SocialLinks {
  github?: string
  linkedin?: string
  twitter?: string
  instagram?: string
  youtube?: string
  [key: string]: string | undefined
}

export interface SeoSettings {
  title?: { en: string; ar: string }
  description?: { en: string; ar: string }
  keywords?: string[]
  ogImage?: string
}
