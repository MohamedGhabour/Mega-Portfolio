# Environment Variables Reference

## Backend (`apps/backend/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | No | `development` | `development` / `production` / `test` |
| `PORT` | No | `4000` | HTTP listen port |
| `MONGODB_URI` | **Yes** | — | MongoDB connection string |
| `JWT_SECRET` | **Yes** | — | ≥32 chars; signs access tokens |
| `JWT_EXPIRES_IN` | No | `15m` | Access token TTL (e.g. `15m`, `1h`) |
| `JWT_REFRESH_SECRET` | **Yes** | — | ≥32 chars; unused currently (refresh tokens stored in DB) |
| `JWT_REFRESH_EXPIRES_IN` | No | `30d` | Unused; rotation TTL controlled by `expiresAt` in DB |
| `MFA_ENCRYPTION_KEY` | **Yes** | — | ≥32 chars; reserved for future MFA secret encryption at rest |
| `R2_ACCOUNT_ID` | No | `''` | Cloudflare account ID; media uploads disabled if blank |
| `R2_ACCESS_KEY_ID` | No | `''` | R2 API key ID |
| `R2_SECRET_ACCESS_KEY` | No | `''` | R2 API secret |
| `R2_BUCKET_NAME` | No | `mega-portfolio-media` | R2 bucket |
| `R2_PUBLIC_URL` | No | `https://cdn.mohamed-ghabour.info` | CDN prefix for served media |
| `CORS_ORIGINS` | No | `http://localhost:3000,http://localhost:3001` | Comma-separated allowed origins |
| `RESEND_API_KEY` | No | `''` | Resend API key; email silently skipped if blank |
| `EMAIL_FROM` | No | `hello@mohamed-ghabour.info` | Sender address for outbound emails |
| `GOOGLE_CLIENT_ID` | No | `''` | Google OAuth client ID; Google login disabled if blank |
| `FRONTEND_URL` | No | `http://localhost:3000` | Web app origin (used in email links) |
| `ADMIN_URL` | No | `http://localhost:3001` | Admin panel origin (used in password reset links) |
| `GITHUB_USERNAME` | No | `MohamedGhabour` | GitHub profile integration |
| `GITHUB_TOKEN` | No | `''` | GitHub API token for higher rate limits |

## Website (`apps/web/.env.local`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NEXT_PUBLIC_SITE_URL` | No | `https://mohamed-ghabour.info` | Used in sitemap.ts; must NOT have trailing slash |
| `NEXT_PUBLIC_API_URL` | No | — | Backend API base URL for server-side fetches |
| `GOOGLE_CLIENT_ID` | No | — | Google OAuth for visitor sign-in |

## Admin Panel (`apps/admin/.env.local`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_URL` | No | `http://localhost:4000` | Backend target for Vite dev proxy; not needed in production builds |

## Production Checklist

- [ ] Generate a unique `JWT_SECRET` (≥32 random bytes): `openssl rand -hex 32`
- [ ] Generate a unique `JWT_REFRESH_SECRET`: same method
- [ ] Generate a unique `MFA_ENCRYPTION_KEY`: same method
- [ ] Set `NODE_ENV=production`
- [ ] Set `MONGODB_URI` to your Atlas connection string
- [ ] Set `CORS_ORIGINS` to production domains only
- [ ] Set `R2_*` variables for media uploads
- [ ] Set `RESEND_API_KEY` for outbound email
- [ ] Set `ADMIN_URL` and `FRONTEND_URL` to production URLs
- [ ] Set `NEXT_PUBLIC_SITE_URL` in web app deployment
