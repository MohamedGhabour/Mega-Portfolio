# Application Structure

This document defines the complete monorepo layout and the internal structure of the Next.js frontend application.

---

## Monorepo Layout

The project uses **pnpm workspaces** as the monorepo tool. No Turborepo or Nx overhead — pnpm workspaces + a root-level `package.json` with workspace scripts covers the requirements.

```
Mega-Portfolio/                        # Repository root
├── package.json                       # Root workspace definition
├── pnpm-workspace.yaml                # Workspace packages list
├── pnpm-lock.yaml                     # Lockfile (committed)
├── .npmrc                             # pnpm configuration
├── .gitignore
├── apps/
│   ├── web/                           # Next.js public frontend
│   └── admin/                         # Vite React admin SPA
├── packages/
│   ├── types/                         # Shared TypeScript types (API contracts)
│   └── utils/                         # Shared pure utilities (date formatting, slugs)
└── docs/                              # Documentation (this directory)
```

### pnpm-workspace.yaml

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

### Root package.json scripts

```json
{
  "scripts": {
    "dev": "pnpm --filter web dev",
    "dev:admin": "pnpm --filter admin dev",
    "build": "pnpm --filter web build && pnpm --filter admin build",
    "lint": "pnpm -r lint",
    "typecheck": "pnpm -r typecheck",
    "test": "pnpm -r test"
  }
}
```

---

## packages/types

Shared TypeScript interfaces for API contracts. Both `apps/web` and `apps/admin` import from here, ensuring the frontend and admin panel agree on the same data shapes.

```
packages/types/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts              # Re-exports everything
    ├── api.ts                # ApiResponse<T>, ApiError, PaginatedResponse<T>
    ├── project.ts            # Project, ProjectListItem
    ├── blog.ts               # BlogPost, BlogPostListItem
    ├── skill.ts              # Skill, SkillCategory
    ├── experience.ts         # Experience
    ├── service.ts            # Service
    ├── booking.ts            # Booking, TimeSlot, WorkingHours
    ├── contact.ts            # ContactInquiry
    ├── media.ts              # MediaAsset
    ├── user.ts               # User, AdminUser
    └── settings.ts           # SiteSettings, SEOSettings
```

---

## apps/web — Next.js Frontend

```
apps/web/
├── package.json
├── tsconfig.json              # Extends base config, path aliases
├── next.config.ts             # Next.js configuration
├── tailwind.css               # Tailwind v4 @import and @theme block
├── postcss.config.mjs
├── middleware.ts              # next-intl locale detection
├── .env.local                 # Local development secrets (gitignored)
├── .env.example               # Template with all required variables
└── src/
    ├── app/                   # Next.js App Router (see FRONTEND_ARCHITECTURE.md)
    ├── components/            # Globally shared, presentation-only components
    ├── features/              # Feature-scoped component sets
    ├── lib/                   # Utility modules (API client, auth, i18n helpers)
    ├── hooks/                 # Shared React hooks
    ├── types/                 # App-local type augmentations (re-exports packages/types)
    ├── utils/                 # Pure utility functions
    ├── config/                # Application constants and configuration
    └── styles/                # Global CSS (beyond Tailwind)
```

### src/components/

Shared UI primitives and layout components with no business logic.

```
components/
├── ui/                        # Base primitives wrapping Radix UI
│   ├── button.tsx
│   ├── dialog.tsx
│   ├── dropdown-menu.tsx
│   ├── input.tsx
│   ├── label.tsx
│   ├── select.tsx
│   ├── tabs.tsx
│   └── tooltip.tsx
├── layout/
│   ├── header.tsx             # Site header (Server Component wrapper)
│   ├── footer.tsx
│   ├── locale-switcher.tsx    # Language toggle (Client Component)
│   └── theme-toggle.tsx       # Dark/light toggle (Client Component)
└── common/
    ├── seo-head.tsx           # JSON-LD injection helper
    ├── error-boundary.tsx
    └── loading-spinner.tsx
```

**Rule:** Components in `components/` have no data fetching. They receive all data as props.

### src/features/

Feature-scoped sets that may include both Server and Client components, local hooks, and types.

```
features/
├── projects/
│   ├── project-grid.tsx       # Server Component — fetches and renders list
│   ├── project-card.tsx       # Server Component — renders single card
│   ├── project-detail.tsx     # Server Component — renders case study
│   └── types.ts               # Feature-local type aliases
├── blog/
│   ├── post-grid.tsx
│   ├── post-card.tsx
│   ├── post-detail.tsx
│   ├── post-content.tsx       # Renders rich text safely
│   └── types.ts
├── skills/
│   ├── skills-grid.tsx
│   └── skill-card.tsx
├── experience/
│   ├── experience-timeline.tsx
│   └── experience-item.tsx
├── contact/
│   ├── contact-form.tsx       # Client Component — form + mutation
│   └── contact-confirmation.tsx
├── booking/
│   ├── booking-wizard.tsx     # Client Component — multi-step form
│   ├── availability-calendar.tsx
│   ├── slot-picker.tsx
│   └── booking-confirmation.tsx
├── auth/
│   ├── sign-in-button.tsx     # Client Component
│   ├── sign-out-button.tsx
│   └── account-info.tsx
└── social/
    ├── github-stats.tsx       # Server Component — fetches GitHub data
    ├── social-links.tsx
    └── youtube-embed.tsx      # Client Component — lazy loaded
```

### src/lib/

Utility modules used across the application.

```
lib/
├── api/
│   ├── client.ts              # Typed fetch wrapper
│   ├── projects.ts            # Project-specific API calls
│   ├── blog.ts
│   ├── skills.ts
│   ├── experience.ts
│   ├── contact.ts
│   ├── booking.ts
│   └── media.ts
├── auth/
│   └── config.ts              # Auth.js v5 configuration
├── i18n/
│   ├── config.ts              # next-intl configuration
│   └── request.ts             # getRequestConfig for server components
└── seo/
    ├── generate-metadata.ts   # Shared metadata generation helpers
    └── structured-data.ts     # JSON-LD generation helpers
```

### src/hooks/

```
hooks/
├── use-locale.ts              # Returns current locale
├── use-rtl.ts                 # Returns true when locale is RTL
├── use-media-query.ts         # Responsive breakpoint detection
└── use-booking.ts             # TanStack Query hooks for booking flows
```

### src/config/

```
config/
├── routes.ts                  # Typed route constants
├── locales.ts                 # Supported locales: ['en', 'ar']
└── env.ts                     # Zod-validated environment variable access
```

---

## Naming Conventions

| Thing | Convention | Example |
|-------|-----------|---------|
| Component files | kebab-case | `project-card.tsx` |
| Component exports | PascalCase | `export function ProjectCard` |
| Hook files | kebab-case, `use-` prefix | `use-booking.ts` |
| Hook exports | camelCase, `use` prefix | `export function useBooking` |
| Utility files | kebab-case | `format-date.ts` |
| Type files | kebab-case | `booking.ts` |
| Type exports | PascalCase | `type Booking` |
| Constants | SCREAMING_SNAKE_CASE | `MAX_FILE_SIZE_MB` |
| Environment variables | `NEXT_PUBLIC_` prefix for client-exposed | `NEXT_PUBLIC_API_URL` |

---

## Environment Variables

All environment variables are documented in `apps/web/.env.example`. Variables without the `NEXT_PUBLIC_` prefix are server-only.

```bash
# apps/web/.env.example

# Backend API
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
API_URL=http://localhost:4000/api/v1   # server-side only (internal URL in Docker)

# Auth.js
AUTH_SECRET=                           # openssl rand -hex 32
AUTH_URL=http://localhost:3000         # canonical app URL

# Google OAuth (Auth.js provider)
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=

# ISR revalidation
REVALIDATION_SECRET=                   # openssl rand -hex 32
```

---

## File Colocation Rules

1. A component used in only one feature lives **inside that feature folder**.
2. A component used in two or more features is **promoted to `components/`**.
3. Test files live **alongside the file they test** (`project-card.test.tsx` next to `project-card.tsx`).
4. Translation keys for a feature live in `messages/en.json` under a namespace matching the feature folder name.

---

## Related Documents

- [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) — Rendering strategies
- [ROUTING_AND_NAVIGATION.md](ROUTING_AND_NAVIGATION.md) — Route definitions
- [COMPONENT_ARCHITECTURE.md](COMPONENT_ARCHITECTURE.md) — Component taxonomy rules
