# Routing and Navigation

All public routes are prefixed with a locale segment (`/en` or `/ar`). This document defines every route, the middleware that enforces locale detection, and the patterns for route protection.

---

## Route Definitions

### Public Routes

| Route | File | Rendering | Description |
|-------|------|-----------|-------------|
| `/{locale}` | `app/[locale]/page.tsx` | SSG | Home page |
| `/{locale}/about` | `app/[locale]/about/page.tsx` | SSG | About page |
| `/{locale}/projects` | `app/[locale]/projects/page.tsx` | SSG | Project listing |
| `/{locale}/projects/{slug}` | `app/[locale]/projects/[slug]/page.tsx` | SSG | Project case study |
| `/{locale}/blog` | `app/[locale]/blog/page.tsx` | ISR (60s) | Blog listing |
| `/{locale}/blog/{slug}` | `app/[locale]/blog/[slug]/page.tsx` | ISR (60s) | Blog post |
| `/{locale}/skills` | `app/[locale]/skills/page.tsx` | SSG | Skills page |
| `/{locale}/experience` | `app/[locale]/experience/page.tsx` | SSG | Experience timeline |
| `/{locale}/services` | `app/[locale]/services/page.tsx` | SSG | Services listing |
| `/{locale}/contact` | `app/[locale]/contact/page.tsx` | SSG | Contact page |
| `/{locale}/book` | `app/[locale]/book/page.tsx` | SSR | Booking page |

### Authenticated Visitor Routes

| Route | File | Rendering | Auth Required |
|-------|------|-----------|--------------|
| `/{locale}/account` | `app/[locale]/account/page.tsx` | SSR | Google sign-in |
| `/{locale}/account/bookings` | `app/[locale]/account/bookings/page.tsx` | SSR | Google sign-in |

### System Routes

| Route | Description |
|-------|-------------|
| `/sitemap.xml` | Auto-generated sitemap |
| `/robots.txt` | Auto-generated robots.txt |
| `/api/revalidate` | ISR on-demand revalidation endpoint |
| `/api/auth/[...nextauth]` | Auth.js route handler |

### Redirects

| From | To | Condition |
|------|----|-----------|
| `/` | `/en` | Root always redirects to default locale |
| `/projects` | `/en/projects` | Locale-less paths redirect to default locale |

---

## Locale Detection Middleware

`middleware.ts` runs on every request to detect and enforce locale routing. It uses `next-intl`'s `createMiddleware`.

```typescript
// middleware.ts
import createMiddleware from 'next-intl/middleware'
import { locales, defaultLocale } from '@/config/locales'

export default createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always',   // Always include /en or /ar in URL
  localeDetection: true,    // Use Accept-Language header on first visit
})

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
}
```

**Locale detection order:**
1. URL prefix (highest priority — user navigated explicitly)
2. `NEXT_LOCALE` cookie (user's previous explicit selection)
3. `Accept-Language` header from browser
4. Default locale (`en`)

---

## Locale Configuration

```typescript
// src/config/locales.ts
export const locales = ['en', 'ar'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'en'

export const localeNames: Record<Locale, string> = {
  en: 'English',
  ar: 'العربية',
}

export const localeDirections: Record<Locale, 'ltr' | 'rtl'> = {
  en: 'ltr',
  ar: 'rtl',
}
```

---

## next-intl Configuration

```typescript
// src/lib/i18n/request.ts
import { getRequestConfig } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { locales } from '@/config/locales'

export default getRequestConfig(async ({ locale }) => {
  if (!locales.includes(locale as any)) notFound()

  return {
    messages: (await import(`../../../messages/${locale}.json`)).default,
  }
})
```

```typescript
// next.config.ts
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/lib/i18n/request.ts')

export default withNextIntl({
  // other Next.js config
})
```

---

## Dynamic Segments

### Project Slug

- Segment: `[slug]`
- Generated at build: `generateStaticParams` calls `GET /api/v1/projects?fields=slug&status=published`
- Fallback: `notFound()` for unknown slugs

### Blog Slug

- Segment: `[slug]`
- Generated at build: `generateStaticParams` calls `GET /api/v1/blog?fields=slug&status=published`
- Fallback: `notFound()` for unknown slugs
- Revalidation: ISR with `revalidate = 60`

---

## Route Protection (Authenticated Visitor)

The middleware adds session checking for protected routes. Auth.js handles the session verification.

```typescript
// middleware.ts — extended with auth
import { auth } from '@/lib/auth/config'

const protectedPaths = ['/account']

// Compose: run next-intl first, then auth check
export default auth(async (req) => {
  const { pathname } = req.nextUrl
  const localeStripped = pathname.replace(/^\/(en|ar)/, '')

  if (protectedPaths.some((p) => localeStripped.startsWith(p))) {
    if (!req.auth) {
      const locale = pathname.split('/')[1] || 'en'
      return Response.redirect(new URL(`/${locale}`, req.url))
    }
  }

  return intlMiddleware(req)
})
```

Unauthenticated visitors trying to access `/account` are redirected to the home page.

---

## Navigation Components

### Internal Links

Always use `next/link` for internal navigation. For locale-aware links, use next-intl's `Link`:

```tsx
import { Link } from '@/lib/i18n/navigation'

// Automatically prepends current locale
<Link href="/projects">Projects</Link>
// Renders as /en/projects or /ar/projects
```

The navigation module wraps next-intl utilities:

```typescript
// src/lib/i18n/navigation.ts
import { createNavigation } from 'next-intl/navigation'
import { locales, defaultLocale } from '@/config/locales'

export const { Link, redirect, usePathname, useRouter } = createNavigation({
  locales,
  defaultLocale,
})
```

### Locale Switcher

The locale switcher sets the `NEXT_LOCALE` cookie and navigates to the same path in the new locale:

```tsx
// components/layout/locale-switcher.tsx — Client Component
'use client'

import { useRouter, usePathname } from '@/lib/i18n/navigation'
import { locales, localeNames } from '@/config/locales'

export function LocaleSwitcher({ currentLocale }: { currentLocale: string }) {
  const router = useRouter()
  const pathname = usePathname()

  return (
    <select
      value={currentLocale}
      onChange={(e) => router.replace(pathname, { locale: e.target.value })}
      aria-label="Select language"
    >
      {locales.map((locale) => (
        <option key={locale} value={locale}>
          {localeNames[locale]}
        </option>
      ))}
    </select>
  )
}
```

---

## Related Documents

- [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) — Rendering strategies
- [INTERNATIONALIZATION.md](INTERNATIONALIZATION.md) — Translation setup
- [AUTHENTICATION_INTEGRATION.md](AUTHENTICATION_INTEGRATION.md) — Auth.js session handling
