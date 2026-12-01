# System Context — C4 Level 1

This document describes the Mega Portfolio system and its relationships with external users and systems.

---

## Context Diagram

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│                                    INTERNET                                        │
│                                                                                    │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────────────────────┐ │
│  │   Visitor    │    │  Site Owner  │    │       External Systems               │ │
│  │              │    │  (Mohamed)   │    │                                      │ │
│  │ Anyone who   │    │              │    │  Google       GitHub     Cloudflare  │ │
│  │ visits the   │    │ Manages all  │    │  OAuth OIDC   Public     R2 Storage  │ │
│  │ portfolio    │    │ content via  │    │               API        CDN         │ │
│  │ website      │    │ admin panel  │    │                                      │ │
│  └──────┬───────┘    └──────┬───────┘    └───────────────────┬──────────────────┘ │
│         │                   │                                 │                    │
│         │ Browses portfolio  │ Logs in to admin panel         │                    │
│         │ Books services     │ Manages content                │                    │
│         │ Signs in (Google)  │ Responds to inquiries          │                    │
│         │                   │                                 │                    │
│         ▼                   ▼                                 │                    │
│  ┌────────────────────────────────────────────────────────────┤                    │
│  │                                                            │                    │
│  │              MEGA PORTFOLIO SYSTEM                         │                    │
│  │                                                            │                    │
│  │   Public Portfolio Website (Next.js)                       │                    │
│  │   Admin Panel (React SPA)                                  │                    │
│  │   Backend API (Node.js / Express)                          │                    │
│  │   Database (MongoDB)                                        │◄───────────────────┤
│  │                                                            │                    │
│  └────────────────────────────────────────────────────────────┘                    │
│                                                                                    │
│  ┌──────────────────┐    ┌──────────────────────────────────────────────────────┐  │
│  │   Email Service   │    │             Email Recipients                         │  │
│  │   (Resend)        │    │   Visitor (booking confirmations, contact replies)   │  │
│  │                   │    │   Owner (new inquiry/booking notifications)           │  │
│  └──────────────────┘    └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────────────┘
```

---

## People

| Person | Description |
|--------|-------------|
| **Visitor** | A person who visits the portfolio website. May be anonymous or sign in with Google to access personalized features. Can browse projects, read the blog, submit contact inquiries, and book services. |
| **Site Owner** | Mohamed Ghabour. Authenticates to the admin panel to manage all portfolio content, respond to inquiries, manage bookings, and configure site settings. |

---

## External Systems

| System | Used by | Purpose |
|--------|---------|---------|
| **Google OAuth / OIDC** | Backend | Verify Google ID tokens issued when visitors sign in |
| **GitHub Public API** | Backend (via frontend) | Fetch public repository stats for display |
| **Cloudflare R2** | Backend | Store uploaded media files; presigned URL pattern |
| **Cloudflare CDN** | Frontend / visitors | Serve media assets with caching |
| **Resend** | Backend | Transactional email (booking confirmations, notifications, password resets) |

---

## System Responsibilities

| System | Responsibility |
|--------|---------------|
| **Portfolio Website** | Public-facing Next.js application; SEO-optimized, internationalized, accessible |
| **Admin Panel** | Private React SPA for the site owner to manage content and configuration |
| **Backend API** | All data persistence, business logic, authentication, authorization |
| **Database** | MongoDB; stores all content, users, bookings, inquiries |

---

## Related Documents

- [CONTAINER_ARCHITECTURE.md](CONTAINER_ARCHITECTURE.md) — C4 Level 2: how the system is divided into containers
- [DEPLOYMENT_ARCHITECTURE.md](DEPLOYMENT_ARCHITECTURE.md) — Infrastructure topology
