# Admin Panel Domain

The Admin Panel is a private, authenticated single-page application (SPA) for managing all portfolio content.

**URL:** `https://admin.mohamed-ghabour.info`  
**Technology:** Vite + React + TypeScript  
**Access:** Owner only — email + password + TOTP MFA

---

## Fundamental Security Rule

**The Admin Panel never connects to the database directly.**

All operations go through authenticated, authorized Backend API endpoints at `https://api.mohamed-ghabour.info`. The Admin Panel is a UI layer over the Backend. Hiding a button in the UI is not authorization — the Backend enforces all permissions on every request.

---

## Document Index

| Document | Purpose |
|----------|---------|
| [ADMIN_ARCHITECTURE.md](ADMIN_ARCHITECTURE.md) | SPA architecture, module structure, shell |
| [AUTHENTICATION.md](AUTHENTICATION.md) | Login, MFA, JWT, session management |
| [RBAC_AND_PERMISSIONS.md](RBAC_AND_PERMISSIONS.md) | Role definitions, permission matrix |
| [CONTENT_MANAGEMENT.md](CONTENT_MANAGEMENT.md) | Projects, blog, skills, experience, services |
| [MEDIA_MANAGEMENT.md](MEDIA_MANAGEMENT.md) | Upload flow, media library |
| [BOOKING_MANAGEMENT.md](BOOKING_MANAGEMENT.md) | Availability, booking requests |
| [CONTACT_AND_LEADS.md](CONTACT_AND_LEADS.md) | Inquiry inbox, lead management |
| [SETTINGS_AND_SEO.md](SETTINGS_AND_SEO.md) | Site settings, SEO, audit logs |
| [API_CLIENT.md](API_CLIENT.md) | Axios configuration, JWT interceptors |

---

## Technology Stack

| Technology | Version | Role |
|-----------|---------|------|
| Vite | 5.x | Build tool and dev server |
| React | 19.x | UI library |
| TypeScript | 5.x (strict) | Language |
| React Router | v7 | Client-side routing |
| TanStack Query | v5 | Server state management |
| Axios | 1.x | HTTP client |
| React Hook Form | v7 | Form state |
| Zod | v3 | Validation |
| Tailwind CSS | v4 | Styling |
| Radix UI | Latest | Accessible primitives |
| TipTap | 2.x | Rich text editor (blog posts) |

---

## Folder Structure

```
apps/admin/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── index.html
├── .env.example
└── src/
    ├── main.tsx                # App entry point
    ├── app.tsx                 # Router and providers
    ├── routes/                 # Route definitions
    ├── pages/                  # Page components
    ├── features/               # Feature modules
    ├── components/             # Shared UI components
    ├── lib/                    # API client, auth, utilities
    ├── hooks/                  # Shared hooks
    └── types/                  # Type augmentations
```

---

## Relationship to Backend

The Admin Panel is a pure API consumer. It never:
- Accesses MongoDB
- Accesses Cloudflare R2 directly (uses presigned URLs from backend)
- Performs cryptographic operations
- Has access to database connection strings

Every write operation requires a valid JWT with admin role, verified by the Backend on every request.
