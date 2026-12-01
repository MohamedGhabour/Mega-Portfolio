# ADR-009 — Vercel + Railway over Hostinger VPS

**Status:** Accepted  
**Date:** 2026-12-01  
**Replaces:** Initial VPS-first deployment assumption in ARCHITECTURE_OVERVIEW.md

---

## Context

The project requires three deployable artifacts:
1. Frontend — Next.js 15 (SSG/ISR/SSR)
2. Admin Panel — Vite React SPA (static files)
3. Backend API — Node.js + Express

Additionally, MongoDB must be deployed and kept private (not publicly accessible).

The initial architecture assumed a **Hostinger VPS** running all four services under Docker Compose with Nginx as the reverse proxy. This is a valid approach but requires significant infrastructure knowledge to operate: Docker Compose management, Nginx configuration, TLS certificate automation, security hardening, and SSH-based deployment scripting.

---

## Problem

A solo developer building a portfolio site must balance infrastructure control against maintenance overhead. The VPS approach provides maximum control but requires:

- Setting up and securing an Ubuntu server
- Writing and maintaining Docker Compose configurations
- Configuring Nginx server blocks with TLS (Certbot or Cloudflare Origin Certs)
- Building a CI/CD script that SSHs into the VPS, pulls images, and restarts containers
- Managing MongoDB on the VPS (backups, upgrades, monitoring)

For a portfolio site with no multi-tenancy, no custom networking requirements, and no need for root-level access, this overhead is not justified.

---

## Options Considered

### Option A — Hostinger VPS + Docker + Nginx (original plan)

**Pros:**
- Full control over all infrastructure
- Can run everything on one bill (~$10–15/month for a 4 GB VPS)
- No vendor-specific constraints

**Cons:**
- Significant maintenance burden for a solo developer
- Must manually handle TLS, Nginx, SSH hardening, Docker updates
- Manual deployment pipeline required
- No built-in preview environments
- VPS failure = all three services down simultaneously

### Option B — Vercel (Frontend + Admin) + Railway (Backend + MongoDB)

**Pros:**
- Zero infrastructure management: TLS, deployments, scaling handled automatically
- Vercel is purpose-built for Next.js — ISR, Server Components, Image Optimization, Edge Middleware work without configuration
- Push to `main` deploys all three artifacts in parallel, automatically
- Preview deployments on every branch — allows testing before production
- MongoDB on Railway uses private networking: backend connects via `*.railway.internal`, MongoDB never has a public port
- Both platforms have free/hobby tiers sufficient for a portfolio site

**Cons:**
- Less infrastructure control than a VPS
- Monthly cost scales with usage (Vercel Pro ~$20/month if needed; Railway Hobby ~$5/month)
- Vercel is tightly coupled to Vercel — migrating Next.js to another host requires effort
- Railway's free tier has sleep policies (not on paid plans)

### Option C — Fly.io (Backend) + Vercel (Frontend)

**Pros:** More infrastructure control than Railway, good Docker support

**Cons:** Steeper learning curve than Railway, requires Dockerfile, less integrated with MongoDB

---

## Decision

**Option B — Vercel + Railway.**

The tradeoff of less infrastructure control is accepted in exchange for zero infrastructure maintenance overhead. This is the right choice for a solo developer building a portfolio site that:

- Has no multi-tenancy or custom networking requirements
- Benefits enormously from Next.js-native Vercel features (ISR, edge caching, preview deploys)
- Needs MongoDB private networking (Railway handles this via `*.railway.internal`)
- Must be maintainable long-term without DevOps expertise

The domain (`mohamed-ghabour.info`) remains on Hostinger as the registrar, with nameservers delegated to Cloudflare for DNS management.

---

## Architecture

| Service | Platform | Subdomain |
|---------|----------|-----------|
| Frontend (Next.js) | Vercel | `mohamed-ghabour.info` |
| Admin Panel (Vite SPA) | Vercel | `admin.mohamed-ghabour.info` |
| Backend API (Node.js) | Railway | `api.mohamed-ghabour.info` |
| MongoDB | Railway | Private (`mongo.railway.internal`) |
| Media | Cloudflare R2 | `cdn.mohamed-ghabour.info` |
| DNS / CDN / WAF | Cloudflare | Proxies all subdomains |

---

## Consequences

**Positive:**
- No VPS management, no Nginx, no Docker Compose in production
- Automatic TLS on all subdomains
- Preview deploys on every pull request
- MongoDB is never publicly accessible
- Can migrate to VPS later if requirements change — no code changes needed, only deployment config

**Negative:**
- Monthly cost: Railway Hobby (~$5) + Vercel (free or ~$20 Pro) instead of VPS (~$10–15 flat)
- Vercel lock-in for the frontend — Next.js features like ISR and Server Actions work best on Vercel
- Railway free tier sleeps containers — upgrade to Hobby ($5/month) for always-on backend

**Neutral:**
- Hostinger keeps the domain registration — only the nameservers change to Cloudflare

---

## Security Implications

- **MongoDB:** Private networking via `mongo.railway.internal` — never has a public TCP port. Equivalent security to Docker internal networking on a VPS.
- **Admin Panel:** Served from a separate Vercel project on its own subdomain — same security isolation as separate containers.
- **Backend:** Railway provides TLS termination and custom domain support. CORS is restricted to `mohamed-ghabour.info` and `admin.mohamed-ghabour.info` only.
- **Secrets:** All secrets are stored in Vercel/Railway environment variable dashboards — never in GitHub or committed files.

---

## Migration Path (If Needed)

If VPS deployment becomes necessary (cost, compliance, custom networking), the migration path is:

1. Set up a VPS with Docker Compose (the original `architecture/DEPLOYMENT_ARCHITECTURE.md` VPS config serves as a blueprint)
2. Update DNS records to point to the VPS IP
3. Zero application code changes required — only deployment configuration changes

The application code is platform-agnostic.
