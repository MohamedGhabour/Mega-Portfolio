# Environment Management

---

## Environments

| Environment | Purpose | Branch | Frontend | Backend |
|-------------|---------|--------|----------|---------|
| **Development** | Local machine | any | `localhost:3000` | `localhost:4000` |
| **Preview** | PR review | feature branches | Vercel preview URL | Railway (shared) |
| **Production** | Live site | `main` | `mohamed-ghabour.info` | `api.mohamed-ghabour.info` |

---

## Where Secrets Live

| Layer | Where secrets are stored | Never here |
|-------|------------------------|------------|
| Frontend (Vercel) | Vercel project dashboard → Environment Variables | GitHub Secrets, `.env` files committed to git |
| Admin Panel (Vercel) | Vercel project dashboard → Environment Variables | Same |
| Backend (Railway) | Railway service → Variables | GitHub Secrets, `.env` files committed to git |

**Rule:** No `.env` file containing real values is ever committed to git. `.gitignore` enforces this for all workspace packages.

---

## Environment Variable Files

| File | Committed? | Purpose |
|------|-----------|---------|
| `apps/web/.env.example` | Yes | Documents all required Next.js variables |
| `apps/web/.env.local` | No | Local development values |
| `apps/admin/.env.example` | Yes | Documents all required admin variables |
| `apps/admin/.env.local` | No | Local admin dev values |
| `apps/backend/.env.example` | Yes | Documents all required backend variables |
| `apps/backend/.env` | No | Local backend dev values |

---

## Development Setup

Each developer (currently just the owner) copies `.env.example` files and fills in development values:

```bash
# Backend
cp apps/backend/.env.example apps/backend/.env

# Next.js frontend
cp apps/web/.env.example apps/web/.env.local

# Admin panel
cp apps/admin/.env.example apps/admin/.env.local
```

For local development:
- **MongoDB:** Local instance (`docker run -d -p 27017:27017 mongo:7`) or MongoDB Atlas free tier with a dev cluster
- **R2:** Use the real R2 bucket with development credentials, or a local MinIO container for isolation
- **Resend:** Use Resend's test mode — emails are captured in the Resend dashboard and not delivered
- **Google OAuth:** Register `http://localhost:3000` as an authorized redirect URI in Google Cloud Console

---

## Production Environment Variables

### Vercel — Frontend (`apps/web`)

Set in Vercel dashboard → Project → Settings → Environment Variables:

| Variable | Environment | Description |
|----------|-------------|-------------|
| `NEXTAUTH_URL` | Production | `https://mohamed-ghabour.info` |
| `NEXTAUTH_SECRET` | All | 32-byte random secret |
| `NEXT_PUBLIC_API_URL` | All | Backend API URL |
| `AUTH_GOOGLE_ID` | All | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | All | Google OAuth client secret |

### Vercel — Admin Panel (`apps/admin`)

| Variable | Environment | Description |
|----------|-------------|-------------|
| `VITE_API_URL` | All | `https://api.mohamed-ghabour.info` |

### Railway — Backend (`apps/backend`)

Set in Railway dashboard → Service → Variables:

See [docs/03-BACKEND/ENVIRONMENT_VARIABLES.md](../03-BACKEND/ENVIRONMENT_VARIABLES.md) for the full list.

Railway provides built-in variable references. The MongoDB service injects its connection string automatically via:

```
MONGODB_URI=${{Mongo.MONGO_URL}}
```

---

## CI/CD Secrets

The GitHub Actions CI workflow performs only quality checks (lint, typecheck, test, build). It does not deploy. Therefore, it needs no application secrets.

Vercel and Railway deploy automatically from GitHub — they store their own credentials internally.

No deployment secrets in GitHub Actions are required for this stack.

---

## Secret Rotation Procedure

If a secret is compromised:

| Secret | Action |
|--------|--------|
| `NEXTAUTH_SECRET` | Generate new, update in Vercel — all sessions invalidated |
| `JWT_SECRET` | Generate new, update in Railway — all API tokens invalidated |
| `JWT_REFRESH_SECRET` | Generate new, update in Railway — all refresh tokens invalidated |
| `MFA_ENCRYPTION_KEY` | Generate new, update in Railway — all admin MFA enrollments must be re-done |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | Rotate in Cloudflare R2, update in Railway |
| `RESEND_API_KEY` | Rotate in Resend dashboard, update in Railway |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Rotate in Google Cloud Console, update in Vercel |

After rotating a secret, Railway and Vercel automatically redeploy the affected service.

---

## Related Documents

- [docs/03-BACKEND/ENVIRONMENT_VARIABLES.md](../03-BACKEND/ENVIRONMENT_VARIABLES.md) — Complete backend variable reference
- [CI_CD.md](CI_CD.md) — Deployment pipeline
- [PRODUCTION_ENVIRONMENT.md](PRODUCTION_ENVIRONMENT.md) — Platform configuration
