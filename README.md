# Mega Portfolio

> Premium, multilingual, CMS-powered professional platform for Mohamed Ghabour.

**Domain:** https://mohamed-ghabour.info  
**Repository:** Mega-Portfolio  
**Status:** Phase 0 — Documentation Complete  
**Last Updated:** 2026-12-01

---

## What This Is

Mega Portfolio is not a static resume site. It is a scalable personal digital platform designed to:

- Demonstrate serious software engineering capability through live project case studies
- Support multilingual content (English and Arabic at minimum)
- Allow full content management through a dedicated admin panel
- Accept meeting bookings and professional inquiries
- Integrate with professional social networks
- Scale to new features without architectural rewrites

---

## Documentation Structure

| Domain | Location | Status |
|--------|----------|--------|
| Project Overview | [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) | Complete |
| Engineering Principles | [PROJECT_PRINCIPLES.md](PROJECT_PRINCIPLES.md) | Complete |
| Architecture Overview | [ARCHITECTURE_OVERVIEW.md](ARCHITECTURE_OVERVIEW.md) | Complete |
| Technology Decisions | [TECHNOLOGY_DECISIONS.md](TECHNOLOGY_DECISIONS.md) | Complete |
| Requirements | [REQUIREMENTS.md](REQUIREMENTS.md) | Complete |
| Roadmap | [PROJECT_ROADMAP.md](PROJECT_ROADMAP.md) | Complete |
| Glossary | [GLOSSARY.md](GLOSSARY.md) | Complete |
| **Frontend** | [docs/01-FRONTEND/](docs/01-FRONTEND/README.md) | Complete |
| **Admin Panel** | [docs/02-ADMIN-PANEL/](docs/02-ADMIN-PANEL/README.md) | Complete |
| **Backend** | [docs/03-BACKEND/](docs/03-BACKEND/README.md) | Complete |
| System Architecture | [architecture/](architecture/SYSTEM_CONTEXT.md) | Complete |
| Architecture Decisions | [decisions/](decisions/README.md) | Complete |
| Security Review | [docs/SECURITY/SECURITY_REVIEW.md](docs/SECURITY/SECURITY_REVIEW.md) | Complete |
| Infrastructure | [docs/04-INFRASTRUCTURE/](docs/04-INFRASTRUCTURE/README.md) | Complete |
| Documentation Audit | [docs/00-AUDIT/DOCUMENTATION_AUDIT.md](docs/00-AUDIT/DOCUMENTATION_AUDIT.md) | Complete |

---

## Technology Stack Summary

| Layer | Technology | Reason |
|-------|-----------|--------|
| Frontend | Next.js 15 App Router + React 19 | SSR/SSG for SEO, Server Components, Image optimization |
| Frontend Language | TypeScript (strict) | Type safety, refactor confidence |
| Styling | Tailwind CSS v4 | Utility-first, CSS-variable tokens, no config file |
| Component Primitives | Radix UI | Accessible, unstyled, composable |
| Admin Panel | Vite + React + TypeScript | SPA appropriate for authenticated tool |
| Backend | Node.js + Express + TypeScript | Modular monolith, familiar stack |
| Database | MongoDB + Mongoose | Flexible CMS schema |
| Auth (Visitors) | Auth.js v5 (Google OAuth) | Open source, Next.js native |
| Auth (Admin) | Email + Password + TOTP MFA | Maximum credential control |
| File Storage | Cloudflare R2 | Free egress, CDN integration |
| Deployment | Hostinger VPS + Docker + Nginx | Full control, cost efficient |
| DNS / CDN | Cloudflare | DDoS protection, R2 integration |
| i18n | next-intl | App Router native, RTL support |

---

## Phase Status

| Phase | Name | Status |
|-------|------|--------|
| 0 | Documentation and Architecture | ✅ Complete |
| 1 | Frontend Foundation | ⬜ Not Started |
| 2 | Core Website UI/UX Implementation | ⬜ Not Started |
| 3 | Backend Foundation | ⬜ Not Started |
| 4 | Authentication and Google Sign-In | ⬜ Not Started |
| 5 | Admin Panel Foundation | ⬜ Not Started |
| 6 | CMS and Content Management | ⬜ Not Started |
| 7 | Booking and Calendar Integration | ⬜ Not Started |
| 8 | Social Media and External Integrations | ⬜ Not Started |
| 9 | Security and Quality Assurance | ⬜ Not Started |
| 10 | Infrastructure and Deployment | ⬜ Not Started |
| 11 | Monitoring, Automation, and Optimization | ⬜ Not Started |

---

## Quick Start (Phase 1 — After Approval)

```bash
# Create the repository
mkdir mega-portfolio && cd mega-portfolio

# Initialize monorepo (pnpm workspaces recommended)
pnpm init

# Frontend workspace
mkdir apps/web
cd apps/web
pnpx create-next-app@latest . --typescript --tailwind --app --src-dir --no-git
```

See [docs/01-FRONTEND/IMPLEMENTATION_ROADMAP.md](docs/01-FRONTEND/IMPLEMENTATION_ROADMAP.md) for the ordered build plan.

---

## Open Questions (Must Resolve Before Phase 1)

1. Hostinger VPS plan and specifications (RAM, CPU, storage)
2. Preferred Google Analytics property ID or alternative analytics
3. Google Cloud project for OAuth credentials
4. Cloudflare account confirmation for R2 and DNS
5. Email provider for notifications (Resend, SendGrid, or Hostinger mail)
6. Preferred booking flow — self-managed slots or external provider (Cal.com)
7. MongoDB Atlas tier selection or self-hosted MongoDB on VPS
8. Final supported locales beyond English and Arabic

---

## Repository Layout

```
Mega-Portfolio/
├── README.md
├── PROJECT_OVERVIEW.md
├── PROJECT_PRINCIPLES.md
├── ARCHITECTURE_OVERVIEW.md
├── TECHNOLOGY_DECISIONS.md
├── PROJECT_ROADMAP.md
├── REQUIREMENTS.md
├── GLOSSARY.md
├── docs/
│   ├── 00-AUDIT/           (2 documents — audit + final report)
│   ├── 01-FRONTEND/        (22 documents)
│   ├── 02-ADMIN-PANEL/     (10 documents)
│   ├── 03-BACKEND/         (12 documents)
│   ├── 04-INFRASTRUCTURE/  (7 documents)
│   └── SECURITY/           (1 document)
├── architecture/           (5 documents)
└── decisions/              (9 documents — README + 8 ADRs)
```
