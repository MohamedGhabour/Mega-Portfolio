# Project Roadmap

## Governance Rules

- Phases are sequential. No phase begins before the previous phase is accepted.
- Each phase has explicit acceptance criteria. All criteria must pass before advancing.
- Architectural decisions made within a phase are recorded as ADRs before implementation begins.
- UI/UX design for Phase 2 requires a separate design brief from the owner.

---

## Phase 0 — Documentation and Architecture

**Status:** ✅ Complete  
**Objective:** Establish the complete engineering foundation documentation before any code is written.

**Deliverables:**
- Complete project documentation (this repository)
- Architecture decision records for all significant choices
- Requirements specification
- Phased implementation roadmap
- Technology stack justification

**Acceptance Criteria:**
- All three documentation domains (Frontend, Admin, Backend) exist and are internally consistent
- No application code exists in the repository
- All open questions are explicitly listed
- Owner has reviewed and approved the architecture

**Prerequisites:** None

---

## Phase 1 — Frontend Foundation

**Status:** ⬜ Not Started  
**Objective:** Create the Next.js application skeleton with all infrastructure in place but no visual UI yet.

**Deliverables:**
- Next.js 15 App Router project initialized in a monorepo (pnpm workspaces)
- TypeScript strict configuration
- Tailwind CSS v4 configured with token foundation
- next-intl configured with English and Arabic locale routing
- Auth.js v5 installed and configured (Google provider registered)
- Base layout (HTML skeleton only, no visual design)
- Error boundaries (`error.tsx`, `not-found.tsx`)
- Loading states (`loading.tsx`)
- Sitemap and robots.txt generation
- ESLint + Prettier configured
- Vitest configured
- Playwright configured
- CI pipeline (GitHub Actions): lint, typecheck, test, build

**Acceptance Criteria:**
- `next build` succeeds with zero TypeScript errors
- ESLint passes with zero errors
- Routes `/en` and `/ar` both render (locale routing works)
- Google Sign-In redirects to Google (OAuth flow initiates)
- Sitemap.xml is generated
- Lighthouse CI passes performance baseline

**Prerequisites:** Phase 0 approved, Google Cloud project created, Auth.js secret configured

**Estimated Complexity:** Medium

---

## Phase 2 — Core Website UI/UX Implementation

**Status:** ⬜ Not Started  
**Objective:** Implement the complete public-facing website with final visual design.

**Note:** This phase requires the owner to provide detailed UI/UX briefs for each section before implementation begins. See [docs/01-FRONTEND/DESIGN_SYSTEM_CONTRACT.md](../docs/01-FRONTEND/DESIGN_SYSTEM_CONTRACT.md) for how briefs are translated into code.

**Deliverables:**
- Design token implementation (colors, typography, spacing from brief)
- Home page with all sections
- About page
- Projects listing and detail pages
- Skills page
- Experience page
- Services page
- Blog listing and article pages
- Contact page with form
- Fully responsive layouts (mobile-first)
- Dark/light mode
- RTL layout for Arabic locale

**Acceptance Criteria:**
- All pages render correctly in English and Arabic
- RTL layout is visually correct for Arabic
- WCAG 2.1 AA passes via axe-core automated scan
- Core Web Vitals targets met (LCP < 2.5s, INP < 200ms, CLS < 0.1)
- All pages have correct metadata and OG images

**Prerequisites:** Phase 1 complete, UI/UX brief from owner per section

**Estimated Complexity:** High (design-dependent)

---

## Phase 3 — Backend Foundation

**Status:** ⬜ Not Started  
**Objective:** Create the Express API server with all infrastructure in place.

**Deliverables:**
- Node.js + Express + TypeScript project
- MongoDB connection with Mongoose
- Module structure (auth, users, projects, blog, skills, experience, contact, booking, media, settings, social)
- Request logging (pino)
- Error handling middleware
- Request ID correlation
- Health and version endpoints
- Rate limiting (global + per-route)
- CORS configured
- Helmet security headers
- Input sanitization middleware
- OpenAPI/Swagger documentation skeleton
- Jest + Supertest configured
- Docker configuration

**Acceptance Criteria:**
- `GET /api/v1/health` returns 200 with database status
- All routes return consistent error envelope format
- Rate limiting triggers correctly on threshold routes
- Zero TypeScript errors
- Backend unit test suite passes
- Docker image builds and starts successfully

**Prerequisites:** Phase 1 complete, MongoDB Atlas cluster created or VPS MongoDB configured

**Estimated Complexity:** Medium

---

## Phase 4 — Authentication and Google Sign-In

**Status:** ⬜ Not Started  
**Objective:** Complete authentication flows for visitors and admin.

**Deliverables:**
- Google OAuth flow (visitor sign-in via Auth.js + Backend token issuance)
- Email + password admin authentication with bcrypt
- TOTP MFA enrollment and verification for admin
- JWT access + refresh token rotation
- Protected routes in Frontend (middleware)
- Protected routes in Backend (requireAuth middleware)
- Login and logout flows
- Account page for authenticated visitors
- Password reset flow for admin

**Acceptance Criteria:**
- Visitor can sign in with Google and access account page
- Visitor sign-out clears session
- Admin cannot log in without correct password
- Admin cannot log in without valid TOTP code after enrollment
- Expired JWT triggers refresh; expired refresh triggers re-login
- Protected API routes return 401 without valid token

**Prerequisites:** Phase 3 complete, Google OAuth credentials configured

**Estimated Complexity:** Medium-High

---

## Phase 5 — Admin Panel Foundation

**Status:** ⬜ Not Started  
**Objective:** Create the admin SPA skeleton with authentication and navigation.

**Deliverables:**
- Vite + React + TypeScript admin panel project
- Admin authentication UI (login + MFA verification)
- Application shell (sidebar navigation, header)
- Dashboard skeleton with placeholder widgets
- TanStack Query configured
- Axios API client configured with JWT interceptors
- Route-level code splitting
- Error boundaries

**Acceptance Criteria:**
- Admin can log in and see the dashboard
- Failed login shows appropriate error
- MFA screen appears after correct password
- Unauthenticated access redirects to login
- Zero TypeScript errors

**Prerequisites:** Phase 4 complete

**Estimated Complexity:** Medium

---

## Phase 6 — CMS and Content Management

**Status:** ⬜ Not Started  
**Objective:** Full content management for all portfolio entities.

**Deliverables:**
- Projects CRUD (admin panel + backend)
- Blog posts CRUD with TipTap rich text editor
- Skills CRUD
- Experience CRUD
- Services CRUD
- Social links management
- SEO settings per entity
- Multilingual content fields (EN/AR)
- Frontend pages pulling content from backend APIs
- ISR revalidation for blog posts

**Acceptance Criteria:**
- Creating a project in admin panel appears on public site within 60 seconds (ISR)
- All content entities support English and Arabic fields
- SEO metadata is correct per content item
- Rich text content renders safely (no XSS)

**Prerequisites:** Phase 5 complete

**Estimated Complexity:** High

---

## Phase 7 — Booking and Calendar Integration

**Status:** ⬜ Not Started  
**Objective:** Meeting booking system with availability management.

**Deliverables:**
- Working hours configuration in admin
- Booking request form on frontend
- Availability slot display
- Timezone detection and display
- Booking confirmation email
- Admin booking management (confirm/cancel)
- Google Calendar integration (optional — owner confirms)

**Acceptance Criteria:**
- Visitor cannot book a slot that is already taken
- Booking confirmation email is sent within 30 seconds
- Timezone is correctly handled between visitor and owner
- Admin can confirm and cancel bookings

**Prerequisites:** Phase 6 complete, email provider configured

**Estimated Complexity:** High

---

## Phase 8 — Social Media and External Integrations

**Status:** ⬜ Not Started  
**Objective:** Live social data integration.

**Deliverables:**
- GitHub public repos and contribution data display
- LinkedIn profile link display
- YouTube video embeds
- Social link management in admin
- Caching layer for API responses (avoid rate limits)

**Acceptance Criteria:**
- GitHub data refreshes without manual intervention
- Rate limit errors are handled gracefully (cached fallback)
- All external embeds load without blocking page render

**Prerequisites:** Phase 6 complete

**Estimated Complexity:** Medium

---

## Phase 9 — Security and Quality Assurance

**Status:** ⬜ Not Started  
**Objective:** Comprehensive security audit and test coverage.

**Deliverables:**
- Full OWASP Top 10 review and remediation
- Playwright E2E test suite (happy paths + error scenarios)
- Accessibility audit (axe-core + manual screen reader test)
- Performance audit (Lighthouse CI)
- Dependency audit (`npm audit`)
- CSP headers configured and validated
- Penetration test checklist completion

**Acceptance Criteria:**
- Zero high-severity npm audit findings (or accepted with documented justification)
- Lighthouse performance ≥ 90 on all public pages
- WCAG 2.1 AA automated scan zero violations
- All critical user flows covered by Playwright tests

**Prerequisites:** Phase 8 complete

**Estimated Complexity:** Medium

---

## Phase 10 — Infrastructure and Deployment

**Status:** ⬜ Not Started  
**Objective:** Production VPS deployment.

**Deliverables:**
- Hostinger VPS provisioned and configured
- Docker Compose production stack
- Nginx configuration (reverse proxy + TLS)
- Let's Encrypt certificate automation
- Cloudflare DNS configuration
- Environment variable management
- MongoDB backup schedule configured
- Zero-downtime deployment script

**Acceptance Criteria:**
- `https://mohamed-ghabour.info` serves the frontend
- `https://admin.mohamed-ghabour.info` serves the admin panel
- TLS certificate is valid
- MongoDB is not accessible from public internet
- Backup restore tested and documented

**Prerequisites:** Phase 9 complete, Hostinger VPS provisioned, Cloudflare DNS access

**Estimated Complexity:** Medium

---

## Phase 11 — Monitoring, Automation, and Optimization

**Status:** ⬜ Not Started  
**Objective:** Operational excellence and automated maintenance.

**Deliverables:**
- Uptime monitoring (UptimeRobot or similar)
- Error tracking (Sentry or self-hosted Glitchtip)
- Analytics (Umami or Plausible)
- GitHub Actions CD pipeline
- Automated Lighthouse CI on PRs
- Dependency update automation (Dependabot or Renovate)
- Log aggregation

**Acceptance Criteria:**
- Owner receives alert within 5 minutes of downtime
- Production errors trigger notifications
- CD pipeline deploys on merge to main

**Prerequisites:** Phase 10 complete

**Estimated Complexity:** Medium
