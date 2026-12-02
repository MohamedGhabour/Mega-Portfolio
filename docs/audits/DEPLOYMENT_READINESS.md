# Deployment Readiness

**Date:** 2026-12-02  
**Status:** Ready for staging deployment pending infrastructure provisioning.

## Prerequisites

### Infrastructure
- [ ] MongoDB Atlas cluster (M10+ recommended for production)
- [ ] Cloudflare R2 bucket with public access domain
- [ ] Resend account with verified sender domain
- [ ] Node.js 20+ runtime (backend)
- [ ] Next.js-compatible host (Vercel/Cloudflare Pages for web)
- [ ] Static host or Node adapter (Vite build for admin)

### DNS
- [ ] `mohamed-ghabour.info` → web app
- [ ] `cdn.mohamed-ghabour.info` → R2 public bucket
- [ ] API subdomain or path (e.g. `api.mohamed-ghabour.info`) → backend

## Build Commands

```bash
# From monorepo root
pnpm install

# Backend
cd apps/backend && pnpm build   # outputs to dist/

# Website
cd apps/web && pnpm build       # Next.js build

# Admin Panel
cd apps/admin && pnpm build     # Vite build → dist/
```

## Backend Startup

```bash
node dist/index.js
```

Required env vars must be set before startup; missing required vars cause immediate `process.exit(1)` with field-level error output.

## Health Check

`GET /health` returns:
- `200 { status: "ok" }` when MongoDB is connected
- `503 { status: "degraded" }` when MongoDB is disconnected

Use this for load-balancer health checks and uptime monitoring.

## First-Run: Create Admin User

No seed script exists yet. Create the first `super_admin` via MongoDB shell or Atlas UI:

```js
db.users.insertOne({
  email: "admin@example.com",
  name: "Admin",
  passwordHash: "<bcrypt hash of initial password>",
  role: "super_admin",
  loginAttempts: 0,
  mfaEnrolled: false,
  mfaEnabled: false,
  mfaBackupCodes: [],
  createdAt: new Date(),
  updatedAt: new Date(),
})
```

After first login (password step), the admin panel will not require TOTP until MFA is enrolled via `/settings/security`.

## MongoDB Indexes

Indexes are created by Mongoose on model registration. For production scale, also add manually:

```js
db.refreshtokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
db.refreshtokens.createIndex({ userId: 1, revokedAt: 1 })
db.projects.createIndex({ slug: 1 }, { unique: true })
db.blogposts.createIndex({ slug: 1 }, { unique: true })
```

## CORS Configuration

Set `CORS_ORIGINS` to match the exact origins of deployed web and admin apps:

```
CORS_ORIGINS=https://mohamed-ghabour.info,https://admin.mohamed-ghabour.info
```

## Reverse Proxy (Nginx example)

```nginx
location /api/ {
  proxy_pass http://backend:4000;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

The backend has `app.set('trust proxy', 1)` which reads `X-Forwarded-For` for real client IP.

## Deployment Order

1. Deploy MongoDB Atlas, verify connection
2. Deploy backend with all required env vars
3. Verify `/health` returns 200
4. Create first admin user in DB
5. Deploy web app with `NEXT_PUBLIC_SITE_URL` set
6. Deploy admin panel pointing to backend API
7. Test full auth flow (login → TOTP → dashboard)
