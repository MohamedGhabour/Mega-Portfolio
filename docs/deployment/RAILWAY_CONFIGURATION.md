# Railway Configuration — Backend

**Service:** `apps/backend` (Node.js / Express / TypeScript)  
**Platform:** Railway (nixpacks auto-detected, Node.js runtime)

---

## Monorepo Deployment Requirement

The backend is part of a pnpm workspace monorepo. It depends on `@mega/types` (workspace package at `packages/types/`). Railway must install from the **monorepo root**, not from `apps/backend/` in isolation.

Railway supports monorepo deployments by configuring a custom root directory and build commands that target the specific service.

---

## Railway Project Setup

### 1. Connect Repository

In the Railway dashboard:
1. Create a new project → **Deploy from GitHub repo**
2. Select the `mega-portfolio` repository
3. Railway will auto-detect the monorepo

### 2. Service Configuration

In the Railway service settings, configure:

| Setting | Value |
|---------|-------|
| **Root Directory** | `/` (monorepo root — do NOT set to `apps/backend`) |
| **Install Command** | `pnpm install --frozen-lockfile` |
| **Build Command** | `pnpm --filter=backend build` |
| **Start Command** | `node apps/backend/dist/index.js` |
| **Health Check Path** | `/health` |
| **Health Check Timeout** | `300` seconds |

### 3. Node Version

No `.nvmrc` file exists in the repository. Railway's Nixpacks will select a Node.js version automatically. To pin to Node 22 (the version used during development), one of:

**Option A — Add `.nvmrc` to repo root** (recommended):
```
22
```

**Option B — Set Railway environment variable:**
```
NIXPACKS_NODE_VERSION=22
```

> The `tsconfig.json` targets `ES2022` and uses `Node16` module resolution. Node 18+ is required; Node 20 or 22 is recommended.

---

## `railway.toml`

Create this file at `apps/backend/railway.toml` (Railway looks for it in the service's root directory, which you should set to the monorepo root — however the convention is to put it at the backend directory and configure Railway to use it from there via build settings).

**Recommended approach:** place at **monorepo root** as `railway.toml`:

```toml
[build]
builder = "NIXPACKS"
buildCommand = "pnpm install --frozen-lockfile && pnpm --filter=backend build"

[deploy]
startCommand = "node apps/backend/dist/index.js"
healthcheckPath = "/health"
healthcheckTimeout = 300
restartPolicyType = "ON_FAILURE"
restartPolicyMaxRetries = 3
numReplicas = 1
```

---

## Required Environment Variables

Set all of these in the Railway service's **Variables** tab:

```
NODE_ENV=production
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/mega-portfolio?retryWrites=true&w=majority
JWT_SECRET=<64-char hex — openssl rand -hex 32>
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=<64-char hex — openssl rand -hex 32, different from JWT_SECRET>
MFA_ENCRYPTION_KEY=<64-char hex — openssl rand -hex 32>
CORS_ORIGINS=https://mohamed-ghabour.info,https://admin.mohamed-ghabour.info
FRONTEND_URL=https://mohamed-ghabour.info
ADMIN_URL=https://admin.mohamed-ghabour.info
R2_ACCOUNT_ID=<cloudflare account id>
R2_ACCESS_KEY_ID=<r2 token key id>
R2_SECRET_ACCESS_KEY=<r2 token secret>
R2_BUCKET_NAME=mega-portfolio-media
R2_PUBLIC_URL=https://cdn.mohamed-ghabour.info
RESEND_API_KEY=re_<your resend api key>
EMAIL_FROM=hello@mohamed-ghabour.info
```

Optional:
```
PORT=4000
GOOGLE_CLIENT_ID=<google oauth client id>
GITHUB_TOKEN=<personal access token>
```

---

## Health Check

The backend exposes `GET /health`:

```json
{
  "status": "ok",
  "version": "1.0.0",
  "timestamp": "2026-12-02T00:00:00.000Z",
  "database": "connected",
  "uptime": 42
}
```

- Returns `200` when MongoDB is connected
- Returns `503` when MongoDB is disconnected
- Use this path for Railway health checks and uptime monitors

---

## Build Output

```
apps/backend/dist/
├── index.js          ← entry point
├── config.js
├── server.js
├── modules/
│   └── ...
└── shared/
    └── ...
```

The `start` command (`node apps/backend/dist/index.js`) must be run from the monorepo root so relative paths resolve correctly.

---

## Custom Domain

After deployment, set a custom domain in the Railway service:
- `api.mohamed-ghabour.info` → Railway deployment URL

Configure DNS:
```
CNAME  api  <your-service>.railway.app
```

Then update `CORS_ORIGINS` and all references to the backend URL.

---

## Logs and Monitoring

The backend uses `pino` structured JSON logging. In Railway, logs appear in the **Logs** tab as structured JSON. Use Railway's log search to filter by level:

```
level":"error"
```

---

## Scaling

The default `numReplicas = 1` is appropriate for a portfolio. If traffic increases:
- Scale to 2+ replicas in Railway dashboard
- Ensure `JWT_SECRET` is identical across all instances (it is, since it's an env var)
- MongoDB connection pooling is handled by Mongoose (default pool size: 5)
