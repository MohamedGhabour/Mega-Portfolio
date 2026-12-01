# ADR-006: Admin Panel as a Separate SPA

**Status:** Accepted  
**Date:** 2026-12-01

---

## Context

The admin panel is the site owner's private management interface. It needs to be:
- Completely inaccessible to the public (no guessing routes)
- Independently deployable from the portfolio website
- Able to use a different auth flow (email + TOTP MFA) from the public site (Google OAuth)

Options considered:
1. **Separate React SPA (Vite)** — deployed to `admin.mohamed-ghabour.info`
2. **Next.js route group** — `/app/(admin)/...` within the same Next.js app
3. **Next.js separate app** — another Next.js app in `apps/admin`
4. **No-code admin tool** — Strapi, Directus, or similar headless CMS

---

## Decision

Use a **separate React SPA built with Vite**, deployed to a separate subdomain and served as static files by Nginx.

---

## Rationale

**Against a Next.js route group:**
- Admin routes in the same Next.js app means the admin code is in the same bundle — even if protected, it's deployed to the same host
- SEO metadata and public-facing performance optimizations for the portfolio would need to co-exist with admin complexity
- A single Next.js app doing both public SSG and private admin creates confusing routing

**Against a separate Next.js app for admin:**
- The admin panel is a highly interactive CRUD interface — it doesn't benefit from SSR or static generation
- Next.js for a pure SPA adds bundle overhead (server components, App Router) with no benefit
- A Vite SPA is simpler, faster to develop, and produces a smaller bundle for a known single-user app

**Against no-code admin (Strapi, Directus):**
- Requires a separate database and service
- UI would need significant customization to match the specific data model (multilingual, booking workflow)
- Vendor lock-in; migrating away later is expensive
- These tools are designed for multi-user CMS at scale — overkill for a one-person portfolio

**Separate Vite SPA provides:**
- Clear security boundary: admin is a separate origin
- Admin JS never loads on the public portfolio (no accidental leakage)
- Different auth flow per app without route guard complexity
- Vite's fast HMR makes admin development faster than Next.js for a pure client-side app
- Deployed as static files to Nginx — no Node.js process needed for the admin panel itself

**Security note:**

The separate origin means the admin panel is on `admin.mohamed-ghabour.info`. It communicates with the backend only via HTTPS REST APIs. The admin panel never connects to MongoDB directly — this is enforced by architecture (no DB credentials exist in the admin panel).

---

## Consequences

- Two separate build processes (Vite for admin, Next.js for portfolio)
- Admin panel is a React SPA with client-side routing — Nginx must serve `index.html` for all routes (`try_files $uri $uri/ /index.html`)
- The admin panel requires the backend API to be running — it has no data fetching without it
- Because it's a separate origin, CORS must be configured on the backend to allow `admin.mohamed-ghabour.info`
