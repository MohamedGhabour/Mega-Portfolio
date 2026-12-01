# ADR-002: Next.js 15 App Router

**Status:** Accepted  
**Date:** 2026-12-01

---

## Context

The public portfolio website requires:
- Server-side rendering for SEO (meta tags, structured data, sitemap)
- Static generation for content that doesn't change frequently (project pages, blog posts)
- Incremental Static Regeneration to reflect admin edits within seconds
- Client-side interactivity for the booking wizard and contact form
- Internationalization (EN/AR) with proper hreflang and alternate links

Options considered:
1. **Next.js 15 App Router** — React Server Components, file-based routing
2. **Next.js 14 Pages Router** — mature, stable, well-documented
3. **Remix** — file-based routing, loader/action model
4. **Nuxt 3** — Vue-based, SSR/SSG, file-based routing
5. **Astro** — islands architecture, great for static sites

---

## Decision

Use **Next.js 15 with the App Router**.

---

## Rationale

**Against Pages Router:**
- Pages Router lacks React Server Components, forcing more client-side JavaScript
- App Router's nested layouts eliminate layout flash between route changes
- App Router's parallel routes and intercepting routes simplify modal patterns
- Pages Router is in maintenance mode; App Router is the future

**Against Remix:**
- next-intl (the i18n library of choice) has first-class Next.js support
- Auth.js v5 is primarily documented for Next.js
- Remix's loader model is powerful but different enough to be a learning curve

**Against Nuxt / Astro:**
- Nuxt requires Vue; the codebase uses React (TypeScript ecosystem preference)
- Astro's islands architecture is excellent for mostly-static sites, but the booking wizard requires significant client-side state that makes islands awkward

**Next.js 15 App Router provides:**
- React Server Components — server fetches for content pages, no client-side waterfall
- `generateStaticParams` + `revalidatePath`/`revalidateTag` for ISR
- `generateMetadata` for dynamic SEO metadata
- Nested layouts — shared header/footer without re-mounting
- next/image for automatic image optimization
- next/font for optimal font loading
- Strong ecosystem support from Auth.js, next-intl, TanStack Query

---

## Consequences

- All new developers must understand the Server Component vs Client Component boundary
- The "use client" directive must be used carefully to minimize client bundle size
- Testing Server Components requires a different approach than testing Client Components
- The App Router's caching model (fetch cache, route cache, router cache) must be understood to avoid stale data
