# CI/CD Pipeline

---

## Overview

The CI/CD pipeline uses **GitHub Actions**. Pushes to `main` trigger the full pipeline: lint → test → build → deploy.

---

## Pipeline Stages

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
│                    │  Accessibility: Playwright + axe-core
└────────┬───────────┘
         │ pass
         ▼
┌────────────────────┐
│  3. Build          │  Docker: build backend image
│                    │  Next.js: `pnpm build` (apps/web)
│                    │  Admin: `pnpm build` (apps/admin) → static files
└────────┬───────────┘
         │ pass
         ▼
┌────────────────────┐
│  4. Push Images    │  Push Docker images to container registry
│     to Registry    │  (GitHub Container Registry or Docker Hub)
└────────┬───────────┘
         │ pass
         ▼
┌────────────────────┐
│  5. Deploy         │  SSH to VPS, pull images, docker-compose up -d
│                    │  Copy admin/dist to /srv/admin/dist
└────────────────────┘
```

---

## GitHub Actions Workflow (sketch)

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  lint-and-typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck

  test:
    runs-on: ubuntu-latest
    needs: lint-and-typecheck
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - run: pnpm install --frozen-lockfile
      - run: pnpm test --filter=backend
      - run: pnpm test --filter=web

  build-and-deploy:
    runs-on: ubuntu-latest
    needs: test
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - run: pnpm install --frozen-lockfile

      # Build Docker image for backend
      - run: docker build -t ghcr.io/mohamedghabour/mega-portfolio-backend:${{ github.sha }} ./apps/backend

      # Build Next.js
      - run: pnpm --filter=web build
        env:
          NEXT_PUBLIC_API_URL: https://api.mohamed-ghabour.info

      # Build admin panel
      - run: pnpm --filter=admin build

      # Push Docker image
      - run: docker push ghcr.io/mohamedghabour/mega-portfolio-backend:${{ github.sha }}

      # Deploy to VPS via SSH
      - uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            cd /srv/mega-portfolio
            export TAG=${{ github.sha }}
            docker-compose -f docker-compose.prod.yml pull
            docker-compose -f docker-compose.prod.yml up -d

      # Copy admin static files
      - uses: appleboy/scp-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          source: "apps/admin/dist/*"
          target: "/srv/admin/dist"
```

---

## Deployment Safety

- **Zero-downtime:** Docker Compose recreates containers one at a time (not simultaneous stop/start)
- **Rollback:** Keep previous Docker image tagged; rollback by updating `TAG` env var and re-running deploy
- **Health check:** Docker healthcheck on the backend container; Compose waits for healthy before routing traffic
- **Failed deploy:** If the new container fails its health check, Docker marks it unhealthy but does not stop the old container automatically — the operator must intervene

---

## Secrets Required in GitHub

| Secret | Value |
|--------|-------|
| `VPS_HOST` | VPS IP address |
| `VPS_USER` | `deploy` |
| `VPS_SSH_KEY` | SSH private key for the deploy user |
| `GHCR_TOKEN` | GitHub Container Registry token (or use `GITHUB_TOKEN`) |

**Decision required:** The owner must set up these secrets in the GitHub repository settings before the pipeline can deploy.

---

## Related Documents

- [PRODUCTION_ENVIRONMENT.md](PRODUCTION_ENVIRONMENT.md) — VPS setup
- [ENVIRONMENT_MANAGEMENT.md](ENVIRONMENT_MANAGEMENT.md) — Environment variables
