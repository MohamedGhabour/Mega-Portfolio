# Frontend Architecture

The Mega Portfolio frontend is a Next.js 15 App Router application. This document describes the internal architecture, rendering strategies, component boundaries, and data flow.

---

## Application Boundaries

The frontend communicates exclusively with the Backend API. It never touches the database, never issues direct queries to MongoDB, and never reads from Cloudflare R2 directly. All data flows through the Backend at `https://api.mohamed-ghabour.info` (or the internal proxy path `/api`).

```mermaid
graph LR
    FE[Next.js Frontend]
    BE[Backend API]
    CF[Cloudflare CDN]
    V[Visitor Browser]

    V --> CF
    CF --> FE
    FE --> BE
```

---

## App Router Internals

### Directory Layout

```
src/app/
├── [locale]/                    # Locale segment (en | ar)
│   ├── layout.tsx               # Root locale layout (dir attribute, fonts, providers)
│   ├── page.tsx                 # Home page
│   ├── about/
│   │   └── page.tsx
│   ├── projects/
│   │   ├── page.tsx             # Projects list (SSG)
│   │   └── [slug]/
│   │       └── page.tsx         # Project detail (SSG)
│   ├── blog/
│   │   ├── page.tsx             # Blog list (ISR)
│   │   └── [slug]/
│   │       └── page.tsx         # Blog post (ISR)
│   ├── skills/
│   │   └── page.tsx
│   ├── experience/
│   │   └── page.tsx
│   ├── services/
│   │   └── page.tsx
│   ├── contact/
│   │   └── page.tsx
│   ├── book/
│   │   └── page.tsx             # Booking page (SSR — availability is dynamic)
│   ├── account/
│   │   └── page.tsx             # Protected: authenticated visitors
│   ├── not-found.tsx
│   ├── error.tsx
│   └── loading.tsx
├── global-error.tsx             # Root-level error boundary
├── layout.tsx                   # Root layout (HTML, viewport, theme)
├── sitemap.ts                   # Sitemap generation
└── robots.ts                    # robots.txt generation
```

### Layouts

**Root layout** (`app/layout.tsx`): Sets `<html>` with no `lang` or `dir` — these are set by the locale layout.

**Locale layout** (`app/[locale]/layout.tsx`): Sets `lang={locale}` and `dir={locale === 'ar' ? 'rtl' : 'ltr'}`. Loads fonts via `next/font`. Wraps in `NextIntlClientProvider` for client components that need translations. Wraps in `SessionProvider` for Auth.js.

---

## Rendering Strategies

Each route uses the rendering strategy appropriate to its data characteristics.

### Static Site Generation (SSG)

Used for: Home page, About, Projects list and detail, Skills, Experience, Services.

```
export const dynamic = 'force-static'
// or omit dynamic — Next.js defaults to static when no dynamic functions used
```

For dynamic segments (project slugs), `generateStaticParams` fetches all published slugs at build time:

```typescript
// app/[locale]/projects/[slug]/page.tsx
export async function generateStaticParams() {
  const projects = await fetchAllProjectSlugs() // hits Backend API
  return projects.map((p) => ({ slug: p.slug }))
}
```

**Consequence:** A new project published in the Admin Panel is not visible until the next build, **unless ISR is used**. For projects, this is acceptable because they are updated infrequently. If faster propagation is required, switch to ISR with a 60-second revalidation interval.

### Incremental Static Regeneration (ISR)

Used for: Blog list, Blog post detail.

```typescript
export const revalidate = 60 // seconds
```

Blog posts are more frequently updated. ISR regenerates the static page in the background after 60 seconds of the first request following a stale-while-revalidate cycle.

For on-demand revalidation when the Admin Panel publishes content, the Backend calls `revalidateTag` via Next.js's cache-tag API, or the Admin Panel hits a revalidation endpoint on the frontend:

```
POST /api/revalidate?tag=blog&secret=REVALIDATION_SECRET
```

The frontend exposes a minimal API route handler (`app/api/revalidate/route.ts`) protected by a shared secret.

### Server-Side Rendering (SSR)

Used for: Booking page (slot availability is real-time), account page (user-specific data).

```typescript
export const dynamic = 'force-dynamic'
// or use cookies(), headers(), or searchParams — Next.js auto-detects
```

SSR pages are always rendered on the server on each request. They are **not cached at the CDN layer** (Cloudflare passes through). The backend response for available slots should be cached at a short TTL (e.g., 5 seconds) to prevent thundering herd.

### Client-Side Rendering (CSR)

Used for: Booking slot selection (interactive calendar), contact form submission feedback, real-time form validation.

Client components are marked with `'use client'` and handle interactivity. They receive initial data via Server Component parents and use TanStack Query for subsequent fetches.

---

## Server Components vs Client Components

### Decision Rule

```
Is this component:
├── Fetching data from the backend?       → Server Component
├── Accessing cookies, headers, params?   → Server Component
├── Using useState, useEffect, hooks?     → Client Component
├── Attaching event listeners (onClick)?  → Client Component
├── Using browser APIs?                   → Client Component
└── Rendering static markup only?        → Server Component (preferred)
```

### Composition Pattern

The recommended pattern is to push Client Components to the **leaves** of the component tree. Server Components can import Client Components; Client Components cannot import Server Components (they would be serialized as plain components).

```
Page (Server)
├── HeroSection (Server) — renders static HTML
├── ProjectGrid (Server) — fetches and renders project cards
│   └── ProjectCard (Server) — no interactivity needed
└── ContactCTA (Client) — has animation/hover state
    └── Button (Client) — has onClick
```

---

## Suspense and Streaming

Wrap data-fetching Server Components in `<Suspense>` to enable streaming HTML to the browser while slow data sources resolve:

```tsx
<Suspense fallback={<ProjectGridSkeleton />}>
  <ProjectGrid />
</Suspense>
```

Layouts are streamed before page content. The root layout's shell (nav, footer) renders immediately while page content loads.

---

## Parallel and Intercepting Routes

### Parallel Routes

Use for dashboard-style layouts where multiple independent sections need their own loading states:

```
app/[locale]/account/
├── @bookings/
│   ├── page.tsx
│   └── loading.tsx
└── @profile/
    ├── page.tsx
    └── loading.tsx
```

### Intercepting Routes

Use for opening project detail as a modal overlay on the projects list page (optional future enhancement):

```
app/[locale]/projects/
├── page.tsx
├── [slug]/
│   └── page.tsx           # Full page at /projects/slug
└── @modal/
    └── (.)projects/[slug]/
        └── page.tsx       # Modal at /projects (intercepted from list)
```

This is a Phase 2+ enhancement. Phase 1 uses standard routing.

---

## Data Fetching Architecture

See [DATA_FETCHING.md](DATA_FETCHING.md) for the complete pattern library.

Summary:
- Server Components: `fetch()` with `cache` and `next.tags` options
- Client Components: TanStack Query `useQuery` and `useMutation`
- Forms: React Hook Form with Zod validation, TanStack Query mutation on submit

---

## Related Documents

- [APPLICATION_STRUCTURE.md](APPLICATION_STRUCTURE.md) — Full directory tree
- [ROUTING_AND_NAVIGATION.md](ROUTING_AND_NAVIGATION.md) — Route definitions
- [DATA_FETCHING.md](DATA_FETCHING.md) — Fetching patterns
- [COMPONENT_ARCHITECTURE.md](COMPONENT_ARCHITECTURE.md) — Component taxonomy
- [INTERNATIONALIZATION.md](INTERNATIONALIZATION.md) — Locale routing
