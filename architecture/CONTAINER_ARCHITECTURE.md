# Container Architecture — C4 Level 2

This document breaks the Mega Portfolio system into its major containers (deployable units or processes).

---

## Container Diagram

```
┌───────────────────────────────────────────────────────────────────────────────┐
│                        MEGA PORTFOLIO SYSTEM                                  │
│                                                                               │
│  ┌─────────────────────────────────┐  ┌─────────────────────────────────┐    │
│  │                                 │  │                                 │    │
│  │   Portfolio Website             │  │   Admin Panel                   │    │
│  │   [Next.js 15 App Router]       │  │   [React 18 + Vite SPA]        │    │
│  │                                 │  │                                 │    │
│  │   Public-facing portfolio       │  │   Private management interface  │    │
│  │   https://mohamed-ghabour.info  │  │   https://admin.             │    │
│  │                                 │  │        mohamed-ghabour.info     │    │
│  │   - Server-side rendering       │  │                                 │    │
│  │   - Static generation           │  │   - Email + TOTP MFA auth       │    │
│  │   - EN/AR i18n                  │  │   - Content CRUD                │    │
│  │   - Google OAuth (visitors)     │  │   - Media upload                │    │
│  │                                 │  │   - Booking management          │    │
│  │   Server: Vercel / VPS Node     │  │   Server: Nginx (static files)  │    │
│  └────────────────┬────────────────┘  └────────────────┬────────────────┘    │
│                   │                                     │                    │
│                   │  HTTPS (REST JSON)                  │  HTTPS (REST JSON) │
│                   │  Bearer token (visitor)             │  Bearer token (admin) │
│                   │  httpOnly cookie (visitor refresh)  │  httpOnly cookie (admin refresh) │
│                   │                                     │                    │
│                   └──────────────────┬──────────────────┘                    │
│                                      │                                       │
│                                      ▼                                       │
│  ┌───────────────────────────────────────────────────────────────────────┐   │
│  │                                                                       │   │
│  │   Backend API                                                         │   │
│  │   [Node.js 20 + Express + TypeScript]                                 │   │
│  │                                                                       │   │
│  │   https://api.mohamed-ghabour.info                                    │   │
│  │                                                                       │   │
│  │   - REST API (versioned /api/v1/)                                     │   │
│  │   - Modular monolith (projects, blog, auth, bookings, media, ...)    │   │
│  │   - Business logic, validation, authorization                         │   │
│  │   - Issues presigned R2 upload URLs                                   │   │
│  │   - Sends transactional email via Resend                              │   │
│  │                                                                       │   │
│  └────────────┬──────────────────────────────────────────────────────────┘   │
│               │                                                               │
│               │  Mongoose driver                                              │
│               ▼                                                               │
│  ┌─────────────────────────────────────────────────────────────────────────┐  │
│  │                                                                         │  │
│  │   Database                                                              │  │
│  │   [MongoDB 7.x]                                                        │  │
│  │                                                                         │  │
│  │   - All content (projects, blog, skills, experience, services)         │  │
│  │   - Users (visitors, admins)                                           │  │
│  │   - Bookings, contact inquiries                                        │  │
│  │   - Media asset metadata                                               │  │
│  │   - Audit logs, settings                                               │  │
│  │                                                                         │  │
│  └─────────────────────────────────────────────────────────────────────────┘  │
│                                                                               │
└───────────────────────────────────────────────────────────────────────────────┘
```

---

## Container Responsibilities

| Container | Technology | Responsibility | Auth |
|-----------|-----------|----------------|------|
| **Portfolio Website** | Next.js 15 | Public portfolio, SEO, i18n | Auth.js v5 (Google OAuth) |
| **Admin Panel** | React 18 + Vite | Content management UI | Email + TOTP MFA → JWT |
| **Backend API** | Express + TypeScript | Business logic, data, authorization | Issues and verifies JWTs |
| **Database** | MongoDB 7 | Persistence for all application data | Backend only (never direct) |

---

## Communication Patterns

| From | To | Protocol | Auth mechanism |
|------|----|---------|----------------|
| Portfolio Website → Backend | HTTPS REST | Bearer token (visitor) or none (public) |
| Admin Panel → Backend | HTTPS REST | Bearer token (admin) |
| Backend → Database | MongoDB wire protocol | Username + password |
| Backend → Resend | HTTPS | Resend API key |
| Backend → Google | HTTPS | Google ID token verification |
| Admin Panel → R2 | HTTPS (presigned URL) | Presigned URL (time-limited, issued by backend) |
| Visitors → CDN | HTTPS | None (public CDN) |

---

## Monorepo Layout

```
mega-portfolio/
├── apps/
│   ├── web/          → Portfolio Website (Next.js)
│   └── admin/        → Admin Panel (React + Vite)
├── packages/
│   ├── types/        → Shared TypeScript type definitions
│   └── utils/        → Shared utility functions
└── backend/          → Backend API (Express)
    └── src/
        ├── modules/  → Domain modules (projects, blog, auth, ...)
        └── shared/   → Cross-cutting concerns (middleware, logger, ...)
```

---

## Related Documents

- [SYSTEM_CONTEXT.md](SYSTEM_CONTEXT.md) — C4 Level 1: external actors
- [DEPLOYMENT_ARCHITECTURE.md](DEPLOYMENT_ARCHITECTURE.md) — How containers are deployed
- [DATA_FLOW.md](DATA_FLOW.md) — Key sequence diagrams
