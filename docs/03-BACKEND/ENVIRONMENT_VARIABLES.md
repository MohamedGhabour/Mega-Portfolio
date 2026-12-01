# Environment Variables

Complete reference for all backend environment variables. Copy this file to `.env` and fill in real values. Never commit `.env` to version control.

---

## .env.example

```bash
# ============================================================
# Server
# ============================================================
NODE_ENV=development          # development | production | test
PORT=4000
LOG_LEVEL=debug               # debug | info | warn | error

# ============================================================
# Database
# ============================================================
MONGODB_URI=mongodb://localhost:27017/megaportfolio
# Production (Atlas):
# MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/megaportfolio?retryWrites=true&w=majority

# ============================================================
# JWT
# ============================================================
JWT_SECRET=                   # REQUIRED — min 64 chars random string
JWT_ACCESS_EXPIRY=15m         # Admin access token lifetime
JWT_REFRESH_EXPIRY=7d         # Admin refresh token lifetime
JWT_VISITOR_ACCESS_EXPIRY=15m
JWT_VISITOR_REFRESH_EXPIRY=7d
JWT_TEMP_EXPIRY=5m            # MFA temp token lifetime

# ============================================================
# Google OAuth (visitor sign-in)
# ============================================================
GOOGLE_CLIENT_ID=             # REQUIRED — from Google Cloud Console
# GOOGLE_CLIENT_SECRET is not needed here — Auth.js handles the OAuth flow

# ============================================================
# Admin MFA
# ============================================================
MFA_ENCRYPTION_KEY=           # REQUIRED — 32 bytes hex (64 chars) for AES-256-GCM TOTP secret encryption

# ============================================================
# Cloudflare R2 (media storage)
# ============================================================
R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=             # REQUIRED
R2_SECRET_ACCESS_KEY=         # REQUIRED
R2_BUCKET_NAME=mega-portfolio
CDN_BASE_URL=https://cdn.mohamed-ghabour.info

# ============================================================
# Email (Resend)
# ============================================================
RESEND_API_KEY=               # REQUIRED
EMAIL_FROM=Mohamed Ghabour <noreply@mohamed-ghabour.info>
ADMIN_EMAIL=                  # Where contact/booking notifications go (owner's email)

# ============================================================
# GitHub (optional — public API stats)
# ============================================================
GITHUB_TOKEN=                 # Optional — prevents rate limiting
GITHUB_USERNAME=MohamedGhabour

# ============================================================
# Frontend revalidation (Next.js ISR)
# ============================================================
REVALIDATION_SECRET=          # Shared secret with Next.js /api/revalidate route
FRONTEND_URL=http://localhost:3000  # Used to call revalidation endpoint

# ============================================================
# CORS
# ============================================================
# These are derived from FRONTEND_URL and ADMIN_URL in production
ADMIN_URL=http://localhost:3001

# ============================================================
# Rate limiting
# ============================================================
# No configuration needed — defaults in rate-limiter.ts are sufficient
# Adjust only if deploying behind a load balancer that changes IP headers

# ============================================================
# Session / Cookie
# ============================================================
COOKIE_DOMAIN=                # Leave empty in dev; set to .mohamed-ghabour.info in prod
# httpOnly refresh token cookie uses SameSite=Strict by default
```

---

## Production Checklist

Before deploying to production, verify these variables are set and correct:

| Variable | Required | Notes |
|----------|---------|-------|
| `NODE_ENV` | Yes | Must be `production` |
| `MONGODB_URI` | Yes | Atlas URI with credentials |
| `JWT_SECRET` | Yes | Rotate if ever exposed |
| `GOOGLE_CLIENT_ID` | Yes | Match Authorized Origins in Google Console |
| `MFA_ENCRYPTION_KEY` | Yes | Changing this invalidates all TOTP enrollments |
| `R2_ENDPOINT` | Yes | Use account-specific endpoint |
| `R2_ACCESS_KEY_ID` | Yes | Minimum permissions: `r2:*` on the bucket |
| `R2_SECRET_ACCESS_KEY` | Yes | |
| `R2_BUCKET_NAME` | Yes | |
| `CDN_BASE_URL` | Yes | Public custom domain with Cloudflare in front |
| `RESEND_API_KEY` | Yes | Verify domain in Resend dashboard |
| `EMAIL_FROM` | Yes | Must match verified sending domain |
| `ADMIN_EMAIL` | Yes | Owner's email address |
| `REVALIDATION_SECRET` | Yes | Shared with `REVALIDATION_SECRET` in `apps/web` |
| `FRONTEND_URL` | Yes | Must match deployed frontend URL |
| `ADMIN_URL` | Yes | Must match deployed admin panel URL |
| `COOKIE_DOMAIN` | Yes in prod | Set to `.mohamed-ghabour.info` for cross-subdomain cookies |

---

## Security Notes

1. **Never log environment variable values** — not in startup logs, not in error messages
2. **Rotate JWT_SECRET** after any potential exposure — this invalidates all issued tokens
3. **Rotate MFA_ENCRYPTION_KEY** requires re-enrollment by all admins — plan for it
4. **R2 credentials** should use a service token with minimum required permissions
5. **RESEND_API_KEY** should be a domain-specific key, not the account root key

---

## Related Documents

- [docs/04-INFRASTRUCTURE/ENVIRONMENT_MANAGEMENT.md](../04-INFRASTRUCTURE/ENVIRONMENT_MANAGEMENT.md) — How environment variables are managed in production
- [AUTHENTICATION_MODULE.md](AUTHENTICATION_MODULE.md) — JWT configuration
- [MEDIA_AND_STORAGE.md](MEDIA_AND_STORAGE.md) — R2 configuration
