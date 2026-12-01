# Deployment Architecture

---

## Production Topology

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            CLOUDFLARE EDGE                                   │
│                                                                              │
│  DNS + CDN + DDoS Protection + WAF                                           │
│                                                                              │
│  mohamed-ghabour.info ──────────────────────► Vercel (Frontend)             │
│  admin.mohamed-ghabour.info ────────────────► Vercel (Admin Panel)          │
│  api.mohamed-ghabour.info ──────────────────► Railway (Backend)             │
│  cdn.mohamed-ghabour.info ──────────────────► Cloudflare R2                 │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
          │                        │                        │
          ▼                        ▼                        ▼
┌──────────────────┐   ┌───────────────────┐   ┌──────────────────────────┐
│   VERCEL         │   │   VERCEL          │   │   RAILWAY                │
│                  │   │                   │   │                          │
│  Next.js 15      │   │  Admin Panel      │   │  Node.js / Express       │
│  (SSG/ISR/SSR)   │   │  (Vite SPA)       │   │  Port :4000              │
│                  │   │                   │   │                          │
│  Auto-scales     │   │  Static deploy    │   │  ┌────────────────────┐  │
│  Edge network    │   │  Separate project │   │  │  MongoDB Service   │  │
│  Zero cold start │   │                   │   │  │  (private network) │  │
│  for static pages│   │                   │   │  └────────────────────┘  │
└──────────────────┘   └───────────────────┘   └──────────────────────────┘
          │                        │                        │
          └────────────────────────┴────────────────────────┘
                                   │
                                   ▼
                        ┌──────────────────┐
                        │  Cloudflare R2   │
                        │  Object Storage  │
                        │  (media files)   │
                        └──────────────────┘
```

**Key architecture points:**
- Frontend and Admin Panel are **separate Vercel projects**, each on their own subdomain
- Backend and MongoDB run on **Railway** in the same private network — MongoDB is never publicly reachable
- Cloudflare proxies all subdomains: CDN caching for the frontend, DDoS protection for the API
- No VPS, no Docker on production — managed platforms handle scaling, TLS, and uptime

---

## Service Breakdown

| Service | Platform | URL | Notes |
|---------|----------|-----|-------|
| Frontend (Next.js) | Vercel | `mohamed-ghabour.info` | Auto-deploy on push to `main` |
| Admin Panel (SPA) | Vercel | `admin.mohamed-ghabour.info` | Separate Vercel project |
| Backend API | Railway | `api.mohamed-ghabour.info` | Custom domain on Railway service |
| MongoDB | Railway | Private (internal Railway URL) | Only accessible by backend service |
| Media Storage | Cloudflare R2 | `cdn.mohamed-ghabour.info` | Zero-egress CDN delivery |

---

## Railway Internal Networking

MongoDB runs as a Railway service in the same project as the backend. The backend connects via Railway's **private networking** (not the public internet):

```
# Backend environment variable on Railway
MONGODB_URI=mongodb://mongo.railway.internal:27017/mega-portfolio
```

Railway private URLs (`*.railway.internal`) are only reachable within the same Railway project. MongoDB is **never** exposed to the public internet — no public TCP port is enabled on the MongoDB service.

---

## Vercel Configuration

### Frontend (apps/web)

```json
// vercel.json (apps/web)
{
  "buildCommand": "pnpm --filter=web build",
  "outputDirectory": "apps/web/.next",
  "installCommand": "pnpm install --frozen-lockfile",
  "framework": "nextjs"
}
```

Environment variables set in Vercel dashboard (not committed):
- `NEXTAUTH_URL` → `https://mohamed-ghabour.info`
- `NEXTAUTH_SECRET` → generated secret
- `NEXT_PUBLIC_API_URL` → `https://api.mohamed-ghabour.info`
- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`

### Admin Panel (apps/admin)

```json
// vercel.json (apps/admin)
{
  "buildCommand": "pnpm --filter=admin build",
  "outputDirectory": "apps/admin/dist",
  "installCommand": "pnpm install --frozen-lockfile",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

The rewrite rule ensures the SPA handles all client-side routes (React Router).

---

## Railway Configuration

```toml
# railway.toml (apps/backend)
[build]
builder = "NIXPACKS"
buildCommand = "pnpm --filter=backend build"

[deploy]
startCommand = "node apps/backend/dist/server.js"
healthcheckPath = "/api/v1/health"
healthcheckTimeout = 30
restartPolicyType = "ON_FAILURE"
restartPolicyMaxRetries = 3
```

Custom domain `api.mohamed-ghabour.info` is configured in Railway's service settings. Railway provides the SSL certificate automatically.

---

## Deployment Process

1. Developer pushes to `main` branch on GitHub
2. **Vercel** automatically detects the push and deploys:
   - Frontend project rebuilds and deploys Next.js
   - Admin project rebuilds and deploys static files
3. **Railway** automatically detects the push and deploys the backend
4. Cloudflare CDN cache is purged for the affected pages (via Next.js ISR or manual purge)

No manual SSH, no Docker commands, no container registry push needed.

---

## Rollback

| Layer | Rollback method |
|-------|----------------|
| Frontend | Vercel dashboard → Deployments → "Promote to Production" on previous deploy |
| Admin Panel | Same as Frontend — Vercel keeps all past deployments |
| Backend | Railway dashboard → Deployments → Redeploy previous |
| MongoDB | Railway daily backups — restore via Railway dashboard or `mongorestore` |

---

## Related Documents

- [CONTAINER_ARCHITECTURE.md](CONTAINER_ARCHITECTURE.md) — Logical component breakdown
- [docs/04-INFRASTRUCTURE/PRODUCTION_ENVIRONMENT.md](../docs/04-INFRASTRUCTURE/PRODUCTION_ENVIRONMENT.md) — Platform configuration
- [docs/04-INFRASTRUCTURE/CI_CD.md](../docs/04-INFRASTRUCTURE/CI_CD.md) — Deployment pipeline
- [decisions/ADR-009-vercel-railway-deployment.md](../decisions/ADR-009-vercel-railway-deployment.md) — Why this stack was chosen
