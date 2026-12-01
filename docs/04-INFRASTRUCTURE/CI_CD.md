# CI/CD Pipeline

---

## Overview

CI runs on **GitHub Actions**. Deployment is handled automatically by **Vercel** (frontend + admin) and **Railway** (backend). There is no manual SSH, no Docker build, no container registry.

```
push to main
     │
     ▼
┌────────────────────┐
│  1. Lint & Type    │  pnpm lint, pnpm typecheck (all workspaces)
│     Check          │
└────────┬───────────┘
         │ pass
         ▼
┌────────────────────┐
│  2. Test           │  Backend: Jest + Supertest
│                    │  Frontend: Vitest + React Testing Library
└────────┬───────────┘
         │ pass
         ▼
┌────────────────────────────────────────────────────────────────┐
│  3. Deploy (parallel)                                          │
│                                                                │
│  Vercel (auto) ──► Frontend (Next.js)        [~2 min]        │
│  Vercel (auto) ──► Admin Panel (Vite SPA)    [~1 min]        │
│  Railway (auto) ─► Backend (Node.js)         [~3 min]        │
└────────────────────────────────────────────────────────────────┘
```

**Key point:** Vercel and Railway listen directly to the GitHub repository. CI quality gates must pass first (via GitHub branch protection rules), but the actual deploy is triggered by the platforms themselves — not by CI scripts.

---

## GitHub Actions — Quality Gate

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  quality:
    name: Lint, Typecheck, Test
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v3
        with:
          version: 9

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Lint (all workspaces)
        run: pnpm lint

      - name: Typecheck (all workspaces)
        run: pnpm typecheck

      - name: Test — backend
        run: pnpm --filter=backend test

      - name: Test — frontend
        run: pnpm --filter=web test

      - name: Build — frontend (smoke test)
        run: pnpm --filter=web build
        env:
          NEXT_PUBLIC_API_URL: https://api.mohamed-ghabour.info
          # NEXTAUTH_SECRET is not needed for build — only runtime
```

This workflow must pass before any deploy is considered valid. Configure GitHub **branch protection** on `main` to require this check before merging.

---

## Vercel — Auto Deploy

Vercel connects directly to the GitHub repository.

| Event | Action |
|-------|--------|
| Push to `main` | Production deploy |
| Push to any other branch | Preview deploy (unique URL per branch) |
| Pull request opened | Preview deploy (linked in PR) |

**No GitHub Actions needed for Vercel deployment.** The connection is configured in the Vercel project settings → Git Integration.

Preview deploy URLs allow reviewing changes before they hit production. The preview URL is automatically posted as a comment in the pull request.

---

## Railway — Auto Deploy

Railway also connects directly to the GitHub repository.

| Event | Action |
|-------|--------|
| Push to `main` | Production deploy |

Railway rebuilds and redeploys the backend service on every push. The healthcheck (`/api/v1/health`) must pass within 30 seconds or the deploy is marked failed and the previous deploy remains live.

**No GitHub Actions needed for Railway deployment.** Configure in Railway project → Service → Source → GitHub Repo.

---

## Branch Protection Rules (GitHub)

Configure on `main` in GitHub → Settings → Branches:

- Require status checks to pass before merging
  - Required check: `quality` (the CI workflow)
- Require pull request reviews: 1 (optional — single developer, can skip)
- Do not allow force pushes
- Do not allow branch deletion

This prevents broken code from reaching `main` and triggering production deploys.

---

## Secrets Required in GitHub

Only the CI quality check needs secrets (for environment-dependent tests):

| Secret | Used in | Purpose |
|--------|---------|---------|
| None required at this stage | — | Vercel/Railway handle their own deployment secrets |

Application secrets (JWT keys, R2 credentials, etc.) are configured directly in the Vercel and Railway dashboards — never in GitHub Secrets and never committed to the repository.

---

## Rollback

| Layer | How |
|-------|-----|
| Frontend | Vercel dashboard → Deployments → "Promote to Production" on any previous deploy |
| Admin Panel | Same as Frontend |
| Backend | Railway dashboard → Deployments → Redeploy any previous deployment |

Railway and Vercel both retain full deployment history. Rollback takes ~1 minute.

---

## Preview Environment Summary

| Branch | Frontend URL | Admin URL | Backend |
|--------|-------------|-----------|---------|
| `main` | `mohamed-ghabour.info` | `admin.mohamed-ghabour.info` | `api.mohamed-ghabour.info` |
| Feature branch | `<branch>-mega-portfolio.vercel.app` | `<branch>-mega-portfolio-admin.vercel.app` | Same Railway instance (staging) |

Preview deploys for the frontend and admin are free on Vercel. The backend has a single Railway deploy shared between production and previews — a separate Railway environment can be added later if isolation is needed.

---

## Related Documents

- [PRODUCTION_ENVIRONMENT.md](PRODUCTION_ENVIRONMENT.md) — Platform configuration
- [ENVIRONMENT_MANAGEMENT.md](ENVIRONMENT_MANAGEMENT.md) — Secret management
- [architecture/DEPLOYMENT_ARCHITECTURE.md](../../architecture/DEPLOYMENT_ARCHITECTURE.md) — Topology
