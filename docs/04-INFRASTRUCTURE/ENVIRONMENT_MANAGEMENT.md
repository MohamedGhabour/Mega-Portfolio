# Environment Management

---

## Environments

| Environment | Purpose | Branch |
|-------------|---------|--------|
| **Development** | Local development on developer machine | any |
| **Production** | Live site on Hostinger VPS | `main` |

There is no staging environment in Phase 3. If needed, a staging environment can be added in Phase 4+ using a second VPS or Docker Compose override.

---

## Environment Variable Files

| File | Committed? | Purpose |
|------|-----------|---------|
| `.env.example` | Yes | Template; all variables documented, no real values |
| `.env` (backend) | No | Local development values |
| `.env.production` | No | Production values (on VPS only) |
| `.env.local` (Next.js) | No | Local Next.js env override |

**Rule:** No `.env` file containing real values is ever committed to git. `.gitignore` enforces this.

---

## Development Setup

Each developer (currently just the owner) copies `.env.example` to `.env` and fills in development values:

```bash
# Backend
cp apps/backend/.env.example apps/backend/.env

# Next.js
cp apps/web/.env.example apps/web/.env.local
```

For local development:
- MongoDB: local instance or Docker (`docker run -d -p 27017:27017 mongo:7`)
- R2: use the real R2 bucket with development credentials, or a local MinIO instance
- Resend: use Resend's test mode (emails go to Resend dashboard, not delivered)
- Google OAuth: register `http://localhost:3000` as an authorized origin in Google Cloud Console

---

## Production Environment Variables

Production `.env` files live on the VPS at:
- `/srv/mega-portfolio/.env.backend`
- `/srv/mega-portfolio/.env.web`

**Access:** Only the `deploy` user and root can read these files (`chmod 600`).

**Update process:**
1. SSH into the VPS as `deploy`
2. Edit the relevant `.env` file
3. Run `docker-compose -f docker-compose.prod.yml up -d` to restart containers with new env vars

---

## CI/CD Secrets

GitHub Actions secrets (not stored in the repository):

| Secret name | Used in | Purpose |
|-------------|---------|---------|
| `VPS_HOST` | Deploy workflow | VPS IP or hostname |
| `VPS_USER` | Deploy workflow | SSH user (`deploy`) |
| `VPS_SSH_KEY` | Deploy workflow | SSH private key |
| `DOCKER_REGISTRY_TOKEN` | Build workflow | Push Docker images |

No application secrets (JWT_SECRET, R2 keys, etc.) are stored in GitHub. They are deployed to the VPS `.env` files manually.

---

## Secret Rotation Procedure

If a secret is compromised:

1. **JWT_SECRET:** Rotate immediately — all existing tokens become invalid; all sessions end
2. **MFA_ENCRYPTION_KEY:** Rotate and re-enroll all admin MFA — all existing TOTP enrollments become invalid
3. **R2 credentials:** Rotate in Cloudflare dashboard, update VPS `.env`, restart backend
4. **RESEND_API_KEY:** Rotate in Resend dashboard, update VPS `.env`, restart backend
5. **Google OAuth secrets:** Rotate in Google Cloud Console (note: this affects Auth.js)

---

## Related Documents

- [docs/03-BACKEND/ENVIRONMENT_VARIABLES.md](../03-BACKEND/ENVIRONMENT_VARIABLES.md) — Complete variable reference
- [CI_CD.md](CI_CD.md) — GitHub Actions secrets configuration
