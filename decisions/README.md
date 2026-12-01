# Architecture Decision Records (ADRs)

This directory contains Architecture Decision Records for the Mega Portfolio project.

An ADR documents a significant architectural decision: the context, the options considered, the decision made, and the consequences. ADRs are immutable once accepted — they record history. If a decision is reversed, a new ADR supersedes it.

## Index

| ADR | Title | Status |
|-----|-------|--------|
| [ADR-001](ADR-001-monorepo-structure.md) | Monorepo with pnpm workspaces | Accepted |
| [ADR-002](ADR-002-nextjs-app-router.md) | Next.js 15 App Router | Accepted |
| [ADR-003](ADR-003-modular-monolith-backend.md) | Modular monolith backend | Accepted |
| [ADR-004](ADR-004-mongodb-over-sql.md) | MongoDB over relational SQL | Accepted |
| [ADR-005](ADR-005-cloudflare-r2-storage.md) | Cloudflare R2 for media storage | Accepted |
| [ADR-006](ADR-006-admin-panel-separate-spa.md) | Admin Panel as a separate SPA | Accepted |
| [ADR-007](ADR-007-auth-js-v5.md) | Auth.js v5 for visitor authentication | Accepted |
| [ADR-008](ADR-008-tailwind-v4.md) | Tailwind CSS v4 | Accepted |
| [ADR-009](ADR-009-vercel-railway-deployment.md) | Vercel + Railway over Hostinger VPS | Accepted |

## Status values

- **Accepted** — in effect
- **Superseded by ADR-NNN** — replaced by a later decision
- **Deprecated** — no longer applies (feature removed)
