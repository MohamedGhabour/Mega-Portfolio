import type { MetadataRoute } from 'next'
import { getAllProjects } from '@/lib/api/projects'
import { getAllPosts } from '@/lib/api/blog'

const baseUrl = process.env['NEXT_PUBLIC_SITE_URL'] ?? 'https://mohamed-ghabour.info'
const locales = ['en', 'ar'] as const

function localizedRoutes(path: string, priority = 0.8) {
  return locales.map((locale) => ({
    url: `${baseUrl}/${locale}${path}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: path === '' ? 1 : priority,
  }))
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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

  const [projects, posts] = await Promise.all([
    getAllProjects().catch(() => []),
    getAllPosts().catch(() => []),
  ])

  const projectRoutes = projects.flatMap((p) => localizedRoutes(`/projects/${p.slug}`, 0.7))
  const blogRoutes = posts.flatMap((p) => localizedRoutes(`/blog/${p.slug}`, 0.7))

  return [
    ...staticRoutes.flatMap((r) => localizedRoutes(r)),
    ...projectRoutes,
    ...blogRoutes,
  ]
}
