# Vercel Configuration

Two separate Vercel projects are required:
1. **Web** (`apps/web`) — public-facing Next.js 15 portfolio site
2. **Admin** (`apps/admin`) — private Vite SPA admin panel

Both are deployed from the same GitHub repository using Vercel's monorepo support.

---

## Project 1 — Public Website (`apps/web`)

### Framework Detection

Vercel auto-detects Next.js. No `vercel.json` is required for the web app.

### Vercel Project Settings

| Setting | Value |
|---------|-------|
| **Framework Preset** | Next.js (auto-detected) |
| **Root Directory** | `apps/web` |
| **Install Command** | `cd ../.. && pnpm install --frozen-lockfile` |
| **Build Command** | `pnpm build` |
| **Output Directory** | `.next` (auto-detected by Next.js preset) |
| **Node.js Version** | 22.x |

> **Monorepo install:** Setting root directory to `apps/web` means Vercel runs commands from that folder. The install command must `cd ../..` first to install the full workspace (required for `@mega/types`).

### Environment Variables (Web — Vercel Dashboard)

| Variable | Environment | Value |
|----------|-------------|-------|
| `NEXT_PUBLIC_API_URL` | Production, Preview, Development | `https://api.mohamed-ghabour.info` |
| `NEXT_PUBLIC_SITE_URL` | Production | `https://mohamed-ghabour.info` |
| `AUTH_SECRET` | Production, Preview | `<openssl rand -hex 32>` |
| `AUTH_URL` | Production | `https://mohamed-ghabour.info` |
| `AUTH_GOOGLE_ID` | Production, Preview | `<google oauth client id>` (optional) |
| `AUTH_GOOGLE_SECRET` | Production, Preview | `<google oauth client secret>` (optional) |

### Custom Domain

Add in Vercel project → Domains:
```
mohamed-ghabour.info
www.mohamed-ghabour.info  → redirect to mohamed-ghabour.info
```

DNS:
```
A      @    76.76.21.21        (Vercel)
CNAME  www  cname.vercel-dns.com
```

### Deployment Branch

Production deploys from `main`. Preview deploys from all other branches.

---

## Project 2 — Admin Panel (`apps/admin`)

### Critical Architecture Note

The admin SPA calls all API endpoints via the **relative path** `/api/v1` (e.g., `GET /api/v1/projects`). In production, the browser resolves this against the admin's own domain. A Vercel rewrite rule is **required** to proxy these calls to the Railway backend.

The refresh token cookie uses `SameSite=Strict`. The Vercel proxy preserves this — from the browser's perspective, all requests are same-site (`admin.domain.com`). The cookie is stored for the admin domain and forwarded by Vercel to the backend.

### Vercel Project Settings

| Setting | Value |
|---------|-------|
| **Framework Preset** | Vite |
| **Root Directory** | `apps/admin` |
| **Install Command** | `cd ../.. && pnpm install --frozen-lockfile` |
| **Build Command** | `pnpm build` |
| **Output Directory** | `dist` |
| **Node.js Version** | 22.x |

### `apps/admin/vercel.json`

This file is **required**. It configures:
1. API proxy → Railway backend (critical for all API calls to work)
2. SPA fallback → serves `index.html` for all client-side routes

```json
{
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "https://REPLACE_WITH_RAILWAY_URL/api/$1"
    },
    {
      "handle": "filesystem"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}
```

**Before deploying:** Replace `REPLACE_WITH_RAILWAY_URL` with the actual Railway backend URL (e.g., `https://mega-portfolio-backend.railway.app`). This is a static file — Vercel does not support environment variable interpolation in `routes.dest`.

> **Why `routes` and not `rewrites`?** Vercel does not allow mixing `rewrites` and the SPA fallback pattern. The `routes` array handles both API proxy and SPA routing in a single configuration.

### Environment Variables (Admin — Vercel Dashboard)

The admin panel has **no required environment variables** for production. The `VITE_API_URL` variable is only used by the Vite dev server proxy and is not referenced in the production build.

| Variable | Environment | Required | Value |
|----------|-------------|----------|-------|
| *(none required)* | — | — | — |

### Custom Domain

Add in Vercel project → Domains:
```
admin.mohamed-ghabour.info
```

DNS:
```
CNAME  admin  cname.vercel-dns.com
```

### Admin Access Restriction (Recommended)

Restrict the admin panel to known IP addresses using Vercel's password protection or Vercel Access Groups:

Vercel Dashboard → Project Settings → Deployment Protection → Enable password protection for the admin project.

Alternatively, restrict at the DNS level if using Cloudflare:
- Set `admin.mohamed-ghabour.info` to Cloudflare Proxied
- Add an IP allowlist firewall rule

---

## Deployment Order

1. Deploy **backend to Railway** first
2. Note the Railway public URL (e.g., `https://mega-portfolio-backend.up.railway.app`)
3. Update `apps/admin/vercel.json` — replace `REPLACE_WITH_RAILWAY_URL` with the Railway URL
4. Commit `apps/admin/vercel.json`
5. Deploy **web to Vercel** (set `NEXT_PUBLIC_API_URL` to Railway URL)
6. Deploy **admin to Vercel** (the `vercel.json` handles all routing)

---

## Vercel CLI Alternative

If using the Vercel CLI instead of the dashboard:

```bash
# Web
cd apps/web
vercel --prod

# Admin
cd apps/admin
vercel --prod
```

Both require the Vercel project to already be linked (`vercel link`).

---

## pnpm Compatibility

Vercel natively supports pnpm. If Vercel fails to detect pnpm:
1. Add `packageManager` field to root `package.json`:
   ```json
   "packageManager": "pnpm@9.x.x"
   ```
2. Or set the `ENABLE_EXPERIMENTAL_COREPACK=1` environment variable in Vercel.
