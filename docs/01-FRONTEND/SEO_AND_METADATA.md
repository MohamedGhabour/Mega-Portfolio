# SEO and Metadata

This document covers the Next.js Metadata API, Open Graph images, JSON-LD structured data, sitemap generation, robots.txt, canonical URLs, and hreflang.

---

## Metadata API

Next.js 15 App Router uses the Metadata API (not `<head>` tags). Two patterns are available:

### Static Metadata

```typescript
// app/[locale]/about/page.tsx
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'About — Mohamed Ghabour',
  description: 'Full-Stack Software Engineer based in Cairo.',
}
```

### Dynamic Metadata (generateMetadata)

For pages where metadata depends on fetched content:

```typescript
// app/[locale]/projects/[slug]/page.tsx
import type { Metadata } from 'next'
import { fetchProjectBySlug } from '@/lib/api/projects'

export async function generateMetadata({
  params,
}: {
  params: { slug: string; locale: string }
}): Promise<Metadata> {
  const project = await fetchProjectBySlug(params.slug, params.locale)

  return {
    title: `${project.title[params.locale]} — Mohamed Ghabour`,
    description: project.summary[params.locale],
    openGraph: {
      title: project.title[params.locale],
      description: project.summary[params.locale],
      images: [{ url: project.coverImageUrl, width: 1200, height: 630 }],
      type: 'article',
    },
    alternates: {
      canonical: `https://mohamed-ghabour.info/${params.locale}/projects/${params.slug}`,
      languages: {
        'en': `https://mohamed-ghabour.info/en/projects/${params.slug}`,
        'ar': `https://mohamed-ghabour.info/ar/projects/${params.slug}`,
      },
    },
  }
}
```

---

## Root Metadata Defaults

```typescript
// app/layout.tsx
import type { Metadata } from 'next'

export const metadata: Metadata = {
  metadataBase: new URL('https://mohamed-ghabour.info'),
  title: {
    template: '%s — Mohamed Ghabour',
    default: 'Mohamed Ghabour — Full-Stack Software Engineer',
  },
  description: 'Full-Stack Software Engineer. Projects, articles, and professional consulting.',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'Mohamed Ghabour',
    images: [{ url: '/og-default.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
  },
  robots: {
    index: true,
    follow: true,
  },
}
```

---

## Open Graph Image Generation

Static OG images are generated at build time using `next/og`:

```typescript
// app/og/route.tsx — dynamic OG image endpoint
import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'

export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const title = searchParams.get('title') ?? 'Mohamed Ghabour'
  const subtitle = searchParams.get('subtitle') ?? ''

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '60px',
          backgroundColor: '#0f172a',
          color: '#f8fafc',
        }}
      >
        <p style={{ fontSize: '24px', color: '#94a3b8' }}>Mohamed Ghabour</p>
        <h1 style={{ fontSize: '64px', fontWeight: 'bold', lineHeight: 1.1 }}>{title}</h1>
        {subtitle && <p style={{ fontSize: '28px', color: '#94a3b8', marginTop: '16px' }}>{subtitle}</p>}
      </div>
    ),
    { width: 1200, height: 630 }
  )
}
```

Usage in metadata:

```typescript
openGraph: {
  images: [`/og?title=${encodeURIComponent(project.title.en)}&subtitle=Case Study`],
}
```

---

## JSON-LD Structured Data

### Person Schema (global, in root layout)

```typescript
// src/lib/seo/structured-data.ts
export function personSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Mohamed Ghabour',
    url: 'https://mohamed-ghabour.info',
    jobTitle: 'Full-Stack Software Engineer',
    sameAs: [
      'https://github.com/MohamedGhabour',
      // LinkedIn, etc. — populated from settings
    ],
  }
}
```

```typescript
// app/[locale]/layout.tsx
import { personSchema } from '@/lib/seo/structured-data'

export default function LocaleLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema()) }}
      />
      {children}
    </>
  )
}
```

### Article Schema (blog posts)

```typescript
export function articleSchema(post: BlogPost, locale: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title[locale],
    description: post.summary[locale],
    author: {
      '@type': 'Person',
      name: 'Mohamed Ghabour',
      url: 'https://mohamed-ghabour.info',
    },
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    image: post.coverImageUrl,
    url: `https://mohamed-ghabour.info/${locale}/blog/${post.slug}`,
  }
}
```

### BreadcrumbList Schema

```typescript
export function breadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }
}
```

---

## Sitemap Generation

```typescript
// app/sitemap.ts
import type { MetadataRoute } from 'next'
import { fetchAllProjectSlugs } from '@/lib/api/projects'
import { fetchAllBlogSlugs } from '@/lib/api/blog'
import { locales } from '@/config/locales'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projectSlugs, blogSlugs] = await Promise.all([
    fetchAllProjectSlugs(),
    fetchAllBlogSlugs(),
  ])

  const baseUrl = 'https://mohamed-ghabour.info'

  // Static pages
  const staticPages = ['', '/about', '/projects', '/blog', '/skills', '/experience', '/services', '/contact', '/book']

  const staticEntries = locales.flatMap((locale) =>
    staticPages.map((path) => ({
      url: `${baseUrl}/${locale}${path}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: path === '' ? 1.0 : 0.8,
    }))
  )

  // Dynamic pages
  const projectEntries = locales.flatMap((locale) =>
    projectSlugs.map((slug) => ({
      url: `${baseUrl}/${locale}/projects/${slug}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }))
  )

  const blogEntries = locales.flatMap((locale) =>
    blogSlugs.map((slug) => ({
      url: `${baseUrl}/${locale}/blog/${slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    }))
  )

  return [...staticEntries, ...projectEntries, ...blogEntries]
}
```

---

## robots.txt

```typescript
// app/robots.ts
import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/account/'],
      },
    ],
    sitemap: 'https://mohamed-ghabour.info/sitemap.xml',
  }
}
```

---

## Canonical URLs and hreflang

Canonical URLs are set per page via `generateMetadata`:

```typescript
alternates: {
  canonical: `https://mohamed-ghabour.info/en/projects/${slug}`,
  languages: {
    'en': `https://mohamed-ghabour.info/en/projects/${slug}`,
    'ar': `https://mohamed-ghabour.info/ar/projects/${slug}`,
    'x-default': `https://mohamed-ghabour.info/en/projects/${slug}`,
  },
}
```

This generates:
```html
<link rel="canonical" href="https://mohamed-ghabour.info/en/projects/my-project" />
<link rel="alternate" hreflang="en" href="https://mohamed-ghabour.info/en/projects/my-project" />
<link rel="alternate" hreflang="ar" href="https://mohamed-ghabour.info/ar/projects/my-project" />
<link rel="alternate" hreflang="x-default" href="https://mohamed-ghabour.info/en/projects/my-project" />
```

---

## SEO Requirements Summary

| Requirement | Implementation |
|-------------|---------------|
| FR-SEO-001: Unique title/description | `generateMetadata` per page |
| FR-SEO-002: OG images | `/og` route handler + `openGraph.images` |
| FR-SEO-003: JSON-LD | `<script type="application/ld+json">` in layouts/pages |
| FR-SEO-004: Sitemap | `app/sitemap.ts` |
| FR-SEO-005: robots.txt | `app/robots.ts` |
| FR-SEO-006: Canonical URLs | `alternates.canonical` in metadata |
| FR-SEO-007: hreflang | `alternates.languages` in metadata |

---

## Related Documents

- [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) — SSG for SEO
- [INTERNATIONALIZATION.md](INTERNATIONALIZATION.md) — Locale routing
