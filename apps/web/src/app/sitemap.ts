import type { MetadataRoute } from 'next'

const baseUrl = 'https://mohamed-ghabour.info'
const locales = ['en', 'ar'] as const

function localizedRoutes(path: string) {
  return locales.map((locale) => ({
    url: `${baseUrl}/${locale}${path}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: path === '' ? 1 : 0.8,
  }))
}

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    '',
    '/about',
    '/projects',
    '/blog',
    '/skills',
    '/experience',
    '/services',
    '/contact',
    '/booking',
  ]

  return staticRoutes.flatMap(localizedRoutes)
}
