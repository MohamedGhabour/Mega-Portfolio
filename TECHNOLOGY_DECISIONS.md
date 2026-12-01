# Technology Decisions

All technology selections follow the principle: use the simplest option that satisfies the requirement. Each section documents what was chosen, why, and what was rejected.

---

## Frontend

### Next.js 15 (App Router)

**Chosen.** Reasons:
- Portfolio pages must be statically generated for SEO — search engines index HTML, not JavaScript
- Server Components eliminate client-side data fetching waterfalls on critical pages
- Built-in `next/image` provides automatic WebP conversion, lazy loading, and blur placeholders
- Built-in `next/font` eliminates layout shift from font loading
- App Router supports parallel routes and intercepting routes for future modal-based overlays
- Large, stable ecosystem with long-term Vercel and community support

**Evaluated and rejected:**

| Option | Rejection Reason |
|--------|-----------------|
| Remix | Smaller ecosystem, less community documentation for edge cases |
| Astro | Insufficient for pages requiring significant interactivity (booking, auth) |
| Gatsby | Declining ecosystem, complex plugin system, slower builds |
| Plain React SPA (Vite) | No SSR/SSG → poor SEO for a portfolio site |
| Nuxt.js | Vue ecosystem; the owner's expertise is in React |

### React 19

**Chosen.** Required by Next.js 15. React 19 introduces stable Server Components, improved `use()` hook for async data, and better Suspense. No additional evaluation required.

### TypeScript (strict mode)

**Chosen.** Reasons:
- Catches integration contract mismatches between frontend and backend at compile time
- Enables safe refactoring as the codebase grows
- Required by all selected tooling

TypeScript configuration uses `strict: true`, `noUncheckedIndexedAccess: true`, and `exactOptionalPropertyTypes: true`.

### Tailwind CSS v4

**Chosen.** Reasons:
- v4 uses CSS-first configuration (no `tailwind.config.js`) — design tokens live in CSS custom properties
- Composable with Radix UI without style conflicts
- Utility-first approach eliminates unused CSS without configuration
- Native CSS cascade layers prevent specificity conflicts

**Note:** v4 syntax differs from v3 — no `@apply` with utility classes, tokens defined with `@theme` block, breakpoints use `sm:`, `md:` as before.

**Evaluated and rejected:**

| Option | Rejection Reason |
|--------|-----------------|
| CSS Modules | Verbose for a component-heavy application |
| Styled Components / Emotion | Runtime CSS-in-JS adds overhead; no SSR streaming benefit |
| Vanilla CSS | Acceptable but slower to develop without utility benefits |
| UnoCSS | Less stable ecosystem, fewer resources |

### Radix UI Primitives

**Chosen.** Reasons:
- Provides accessible, unstyled primitives (Dialog, Popover, Select, Tabs, etc.)
- Zero default styling — 100% visual control via Tailwind
- WCAG-compliant focus management, keyboard navigation, and ARIA attributes built in
- Avoids reimplementing complex accessibility patterns from scratch

### TanStack Query v5

**Chosen** for client-side data fetching only (pages that require real-time updates, authenticated user data).  
Server Components handle initial data for public pages. TanStack Query adds stale-while-revalidate, background refetch, and mutation management where needed.

### Zod

**Chosen** for runtime schema validation of all API responses and form inputs. Provides end-to-end type inference.

### React Hook Form

**Chosen** for form state management. Uncontrolled inputs by default = minimal re-renders. Integrates natively with Zod via `@hookform/resolvers`.

### next-intl

**Chosen** for internationalization. Reasons:
- Designed specifically for Next.js App Router
- Supports server-side translation loading (no client-side bundle bloat)
- RTL layout detection
- Strong TypeScript support for translation key safety

---

## Admin Panel

### Vite + React + TypeScript

**Chosen.** Reasons:
- Admin panel is an authenticated SPA — it does not need SSR or SEO
- Vite provides fast HMR during development, clean production builds
- Same React/TypeScript skills transfer directly from the frontend
- Separating the admin panel as a standalone SPA enforces the security boundary

**Rejected:** Building admin into the Next.js frontend — this would merge public and admin code, complicating security boundaries and bundle size.

### React Router v7 (admin navigation)

**Chosen** for client-side routing within the admin SPA. Stable, well-known, feature-complete.

---

## Backend

### Node.js + Express + TypeScript

**Chosen.** Reasons:
- Familiar stack for the owner (reducing context switching)
- Express is minimal and transparent — no magic
- TypeScript strict mode prevents runtime errors from API contract mismatches
- Well-documented, stable, production-proven

**Evaluated and rejected:**

| Option | Rejection Reason |
|--------|-----------------|
| Fastify | Marginally faster but adds complexity; Express performance is sufficient |
| NestJS | Heavy framework overhead, opinionated structure may conflict with the owner's preferences |
| Hono | Excellent for edge runtimes but overkill for a VPS deployment |
| Go / Rust | Valid choices but require different ecosystem knowledge; JavaScript/TypeScript preferred for consistency |

### MongoDB + Mongoose

**Chosen.** Reasons:
- CMS content (projects, blog posts) has varying structures — flexible document schema suits this better than rigid SQL tables
- No complex many-to-many relational joins required
- Owner has existing Mongoose experience
- Atlas provides managed backups, monitoring, and replica sets

**Evaluated and rejected:**

| Option | Rejection Reason |
|--------|-----------------|
| PostgreSQL | Excellent choice generally, but adds schema migration overhead for flexible CMS content |
| Supabase | Vendor lock-in; adds abstraction over PostgreSQL without clear benefit |
| PlanetScale | MySQL; schema change workflow adds friction for solo developer |

### Redis

**Not included in Phase 1–3.** Redis will be evaluated in Phase 11 if rate limiting requires a distributed store or session caching becomes a bottleneck. The Express rate limiter uses in-memory store for initial phases — acceptable for a single VPS deployment.

---

## Authentication

### Auth.js v5 (NextAuth)

**Chosen** for visitor authentication in the Next.js frontend. Reasons:
- Native Next.js App Router support
- Google OAuth provider built in
- Session management via secure httpOnly cookies
- Open source, no vendor lock-in
- Active maintenance under the new Auth.js v5 branding

### Custom JWT (Backend)

**Chosen** for backend API authentication. Auth.js sessions are for the frontend session layer; the backend issues its own JWTs for API access.

### TOTP MFA for Admin

**Chosen** for admin authentication. Admin access is too sensitive to depend on Google account security. TOTP (RFC 6238) provides a standard, offline-capable second factor. Libraries: `speakeasy` or `otpauth`.

---

## File Storage

### Cloudflare R2

**Chosen.** Reasons:
- Zero egress fees — files served via Cloudflare CDN cost nothing per request
- S3-compatible API — standard AWS SDK works without modification
- Native integration with Cloudflare Workers and CDN if needed later
- 10 GB free tier covers initial usage

**Evaluated and rejected:**

| Option | Rejection Reason |
|--------|-----------------|
| AWS S3 | Egress costs accumulate for a media-heavy portfolio |
| Cloudinary | Paid transforms at scale; R2 + on-demand image transforms sufficient |
| Hostinger file storage | No CDN, no programmatic API comparable to R2 |
| Backblaze B2 | Good option but Cloudflare R2 integrates better with existing Cloudflare DNS |

---

## Deployment

### Vercel (Frontend + Admin Panel — Production)

**Chosen** as the production deployment for both the Next.js frontend and the Vite admin SPA. Reasons:
- Native Next.js support: ISR, Server Components, Image Optimization, Edge Middleware all work out of the box
- Zero-config deployment — push to `main` and it deploys
- Global edge network with built-in CDN — static and ISR pages served from the edge
- Preview deployments on every pull request, free
- Automatic TLS certificate management
- Two separate Vercel projects: one for the frontend (`mohamed-ghabour.info`), one for the admin panel (`admin.mohamed-ghabour.info`)

**Evaluated and noted:** Self-hosting Next.js on a VPS is possible but adds Nginx configuration, Docker maintenance, and manual TLS management with zero benefit for a solo developer.

### Railway (Backend + MongoDB — Production)

**Chosen** as the production deployment for the Node.js backend and MongoDB database. Reasons:
- Private networking between services: the backend connects to MongoDB via `mongo.railway.internal` — MongoDB is never exposed to the public internet
- Simple deployment: connect GitHub repo, push to deploy
- Automatic TLS and custom domain support for the API
- MongoDB backups available on paid plans
- No Docker expertise required to operate

**MongoDB on Railway vs Atlas:**
Railway is chosen over MongoDB Atlas because it keeps backend and database on the same platform (simpler management, no cross-platform networking), and Railway's private networking eliminates egress charges between services.

**Evaluated and noted:** Hostinger VPS + Docker was the original architecture. It was replaced by Vercel + Railway to eliminate VPS management overhead for a solo developer. The tradeoff is less infrastructure control — acceptable for this project's scale.

---

## Analytics and Monitoring

### Umami (self-hosted) or Plausible Cloud

**Recommended** over Google Analytics. Reasons:
- Privacy-first (no cookie consent banner needed in many jurisdictions)
- Lightweight script (< 2 KB)
- Provides Core Web Vitals and page view data

**Decision:** Unresolved — owner must confirm preference. Documented in open questions.

---

## Email

### Resend

**Recommended.** Reasons:
- Developer-friendly API
- React Email template support
- 3,000 emails/month free tier covers contact and booking notifications
- DNS verification via Cloudflare is straightforward

**Alternative:** Hostinger mail SMTP. Lower deliverability than a dedicated transactional provider.

**Decision:** Unresolved — owner must confirm.
