# Production Environment

The production stack uses **managed platforms** — no VPS, no Docker, no Nginx to maintain.

| Concern | Platform | Why |
|---------|----------|-----|
| Frontend (Next.js) | Vercel | Native Next.js support, edge caching, zero-config |
| Admin Panel (SPA) | Vercel | Free static hosting on a subdomain |
| Backend (Node.js) | Railway | Simple deployment, private networking with MongoDB |
| Database (MongoDB) | Railway | Private to backend via `*.railway.internal`, managed backups |
| Media storage | Cloudflare R2 | Zero egress fees, CDN delivery |
| DNS / CDN / WAF | Cloudflare | Proxies all subdomains, DDoS protection |
| Domain registration | Hostinger | `mohamed-ghabour.info` registered here; nameservers point to Cloudflare |

---

## Vercel — Frontend

**Project name:** `mega-portfolio-web`  
**Root directory:** `apps/web`  
**Framework preset:** Next.js  
**Production domain:** `mohamed-ghabour.info`

### Build settings

| Setting | Value |
|---------|-------|
| Build command | `pnpm --filter=web build` |
| Output directory | `.next` (auto-detected) |
| Install command | `pnpm install --frozen-lockfile` |
| Node version | 20.x |

### Environment variables (set in Vercel dashboard)

| Variable | Description |
|----------|-------------|
| `NEXTAUTH_URL` | `https://mohamed-ghabour.info` |
| `NEXTAUTH_SECRET` | 32-byte random secret (generate with `openssl rand -hex 32`) |
| `NEXT_PUBLIC_API_URL` | `https://api.mohamed-ghabour.info` |
| `AUTH_GOOGLE_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret |

### Git integration

Vercel is connected to the `Mega-Portfolio` GitHub repository.  
- **Production branch:** `main` → deploys to `mohamed-ghabour.info`  
- **Preview branches:** any other branch → deploys to a preview URL

---

## Vercel — Admin Panel

**Project name:** `mega-portfolio-admin`  
**Root directory:** `apps/admin`  
**Framework preset:** Vite  
**Production domain:** `admin.mohamed-ghabour.info`

### Build settings

| Setting | Value |
|---------|-------|
| Build command | `pnpm --filter=admin build` |
| Output directory | `dist` |
| Install command | `pnpm install --frozen-lockfile` |

### SPA routing

Vercel must serve `index.html` for all routes so React Router works. Add `vercel.json` to `apps/admin/`:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

### Environment variables

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | `https://api.mohamed-ghabour.info` |

---

## Railway — Backend + MongoDB

**Project name:** `mega-portfolio`  
Two services in the same Railway project: `backend` and `mongodb`.

### Backend service

| Setting | Value |
|---------|-------|
| Source | GitHub — `Mega-Portfolio` repo, `apps/backend` |
| Builder | Nixpacks (auto-detects Node.js) |
| Start command | `node dist/server.js` |
| Health check path | `/api/v1/health` |
| Custom domain | `api.mohamed-ghabour.info` |

```toml
# apps/backend/railway.toml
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

### Backend environment variables (set in Railway dashboard)

| Variable | Description |
|----------|-------------|
| `NODE_ENV` | `production` |
| `PORT` | `4000` |
| `MONGODB_URI` | `mongodb://mongo.railway.internal:27017/mega-portfolio` |
| `JWT_SECRET` | 64-byte random secret |
| `JWT_REFRESH_SECRET` | 64-byte random secret |
| `MFA_ENCRYPTION_KEY` | 32-byte key for TOTP secret encryption |
| `CORS_ORIGINS` | `https://mohamed-ghabour.info,https://admin.mohamed-ghabour.info` |
| `R2_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | R2 API token key ID |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret |
| `R2_BUCKET_NAME` | R2 bucket name |
| `R2_PUBLIC_URL` | `https://cdn.mohamed-ghabour.info` |
| `RESEND_API_KEY` | Resend API key |
| `ADMIN_EMAIL` | Owner's email for notifications |

### MongoDB service

| Setting | Value |
|---------|-------|
| Template | Railway MongoDB template |
| Version | MongoDB 7 |
| Networking | **Private only** — no public TCP port enabled |
| Connection | Via `${{Mongo.MONGO_URL}}` Railway variable reference |
| Backups | Railway automated daily backups (enable in service settings) |

**Private networking:** The backend connects to MongoDB via Railway's internal DNS:

```
MONGODB_URI=mongodb://mongo.railway.internal:27017/mega-portfolio
```

This URL resolves only within the Railway private network. MongoDB is never reachable from the public internet.

---

## Cloudflare R2 — Media Storage

**Bucket name:** `mega-portfolio-media`  
**Public access:** Enabled via custom domain `cdn.mohamed-ghabour.info`

### Setup steps

1. Create bucket in Cloudflare dashboard → R2 → Create bucket
2. Enable public access on the bucket
3. Add custom domain `cdn.mohamed-ghabour.info` → Cloudflare automatically creates the CNAME DNS record
4. Create API token: R2 → Manage R2 API Tokens → Create token (Object Read & Write on this bucket only)
5. Add token credentials to Railway backend environment variables

### CORS policy on R2 bucket

The bucket must allow the backend's presigned URL uploads from the admin panel origin:

```json
[
  {
    "AllowedOrigins": ["https://admin.mohamed-ghabour.info"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["content-type", "content-length"],
    "MaxAgeSeconds": 3600
  }
]
```

---

## Scaling Considerations

| Layer | Current | When to scale |
|-------|---------|--------------|
| Frontend | Vercel free/hobby | Upgrade to Vercel Pro if bandwidth limits are hit |
| Backend | Railway Hobby ($5/mo) | Upgrade Railway plan or add replicas when API latency degrades |
| MongoDB | Railway Hobby | Migrate to Atlas M10+ when data exceeds 1 GB or replication is needed |
| R2 | 10 GB free tier | Add storage as needed — pricing is $0.015/GB/month beyond free |

---

## Related Documents

- [architecture/DEPLOYMENT_ARCHITECTURE.md](../../architecture/DEPLOYMENT_ARCHITECTURE.md) — Full topology diagram
- [DOMAIN_AND_DNS.md](DOMAIN_AND_DNS.md) — Cloudflare DNS configuration
- [CI_CD.md](CI_CD.md) — Automated deployment pipeline
- [decisions/ADR-009-vercel-railway-deployment.md](../../decisions/ADR-009-vercel-railway-deployment.md) — Why this stack was chosen
