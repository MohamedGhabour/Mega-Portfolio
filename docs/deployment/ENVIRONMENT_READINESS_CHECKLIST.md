# Environment Readiness Checklist

**Mega Portfolio — Pre-deployment configuration tracker.**  
Every variable needed to go live. Work through this before creating any Vercel project or Railway service.

Statuses:
- **CODE VERIFIED** — variable traced to source code, format confirmed, default known
- **EXTERNAL VALUE REQUIRED** — must obtain the actual value from an external service
- **OPTIONAL** — service works without it (feature disabled or default is acceptable)
- **NEEDS IMPLEMENTATION** — variable exists in schema but code does not use it yet
- **NEEDS USER ACTION** — requires a decision or manual step you must perform

---

## Railway — Backend

| Variable | Status | Source | Ready? |
|----------|--------|--------|--------|
| `NODE_ENV` | CODE VERIFIED | Set to `production` manually | [ ] |
| `PORT` | OPTIONAL | Railway sets this automatically | [x] auto |
| `MONGODB_URI` | EXTERNAL VALUE REQUIRED | MongoDB Atlas → Connect → Drivers | [ ] |
| `JWT_SECRET` | NEEDS USER ACTION | Generate: `openssl rand -hex 32` | [ ] |
| `JWT_EXPIRES_IN` | OPTIONAL | Default `15m` is appropriate | [x] default |
| `JWT_REFRESH_EXPIRES_IN` | OPTIONAL | Default `7d`. Read by `issueRefreshToken()` to set `expiresAt`. | [x] default |
| `MFA_ENCRYPTION_KEY` | NEEDS USER ACTION | Generate: `openssl rand -hex 32` — must be exactly 64 hex chars (32 bytes). Encrypts TOTP secrets in MongoDB (AES-256-GCM). | [ ] |
| `R2_ACCOUNT_ID` | EXTERNAL VALUE REQUIRED | Cloudflare dashboard → R2 → Account ID | [ ] |
| `R2_ACCESS_KEY_ID` | EXTERNAL VALUE REQUIRED | Cloudflare → My Profile → API Tokens → R2 token | [ ] |
| `R2_SECRET_ACCESS_KEY` | EXTERNAL VALUE REQUIRED | Same R2 token creation | [ ] |
| `R2_BUCKET_NAME` | CODE VERIFIED | Use `mega-portfolio-media` | [x] confirmed |
| `R2_PUBLIC_URL` | EXTERNAL VALUE REQUIRED | Custom domain set up in R2: `https://cdn.mohamed-ghabour.info` | [ ] |
| `CORS_ORIGINS` | NEEDS USER ACTION | Set to `https://mohamed-ghabour.info,https://admin.mohamed-ghabour.info` | [ ] |
| `RESEND_API_KEY` | EXTERNAL VALUE REQUIRED | Resend dashboard → API Keys | [ ] |
| `EMAIL_FROM` | CODE VERIFIED | `hello@mohamed-ghabour.info` (verify domain in Resend first) | [ ] |
| `GOOGLE_CLIENT_ID` | OPTIONAL | Google Cloud Console → OAuth 2.0 Client ID. Required only for visitor Google sign-in. | [ ] opt |
| `FRONTEND_URL` | NEEDS USER ACTION | Set to `https://mohamed-ghabour.info` | [ ] |
| `ADMIN_URL` | NEEDS USER ACTION | Set to `https://admin.mohamed-ghabour.info` | [ ] |
| `GITHUB_USERNAME` | OPTIONAL | Default `MohamedGhabour` is correct | [x] default |
| `GITHUB_TOKEN` | OPTIONAL | Only needed for >60 GitHub API req/hour | [ ] opt |

### Seed Script (run once after first Railway deployment)

| Variable | Status | Source | Ready? |
|----------|--------|--------|--------|
| `MONGODB_URI` | EXTERNAL VALUE REQUIRED | Same Atlas URI as server | [ ] |
| `ADMIN_EMAIL` | NEEDS USER ACTION | Your admin email address | [ ] |
| `ADMIN_PASSWORD` | NEEDS USER ACTION | Strong password, min 12 chars | [ ] |
| `ADMIN_NAME` | OPTIONAL | Display name, defaults to `Administrator` | [ ] opt |

---

## Vercel — Website (`apps/web`)

| Variable | Status | Source | Ready? |
|----------|--------|--------|--------|
| `NEXT_PUBLIC_API_URL` | NEEDS USER ACTION | Set to Railway backend URL after Railway is deployed: `https://api.mohamed-ghabour.info` | [ ] |
| `NEXT_PUBLIC_SITE_URL` | OPTIONAL | Set to `https://mohamed-ghabour.info`. Defaults to that value if unset. | [ ] opt |
| `AUTH_SECRET` | NEEDS USER ACTION | Generate: `openssl rand -hex 32` | [ ] |
| `AUTH_URL` | NEEDS USER ACTION | Set to `https://mohamed-ghabour.info` | [ ] |
| `AUTH_GOOGLE_ID` | OPTIONAL | Google Cloud Console → OAuth 2.0 Client ID. Required for visitor Google sign-in. | [ ] opt |
| `AUTH_GOOGLE_SECRET` | OPTIONAL | Same Google OAuth client secret | [ ] opt |

---

## Vercel — Admin Panel (`apps/admin`)

| Variable | Status | Source | Ready? |
|----------|--------|--------|--------|
| *(No Vercel env vars required)* | CODE VERIFIED | All routing via `apps/admin/vercel.json` | [x] |

**One manual step required:** Before deploying admin to Vercel, update `apps/admin/vercel.json` to replace `REPLACE_WITH_RAILWAY_URL` with the actual Railway backend URL. See [`VERCEL_CONFIGURATION.md`](./VERCEL_CONFIGURATION.md) Step 7a.

---

## Local Development

| Variable | App | Status | Notes |
|----------|-----|--------|-------|
| `MONGODB_URI` | Backend | NEEDS USER ACTION | Use `mongodb://localhost:27017/mega-portfolio` for local MongoDB |
| `JWT_SECRET` | Backend | NEEDS USER ACTION | Any 32+ char string for local dev |
| `JWT_REFRESH_SECRET` | Backend | NEEDS USER ACTION | Any 32+ char string for local dev |
| `MFA_ENCRYPTION_KEY` | Backend | NEEDS USER ACTION | Any 32+ char string for local dev |
| `AUTH_SECRET` | Web | NEEDS USER ACTION | Any 32+ char string for local dev |
| `VITE_API_URL` | Admin | OPTIONAL | Defaults to `http://localhost:4000` |

---

## Security Pre-Flight

Before going live, verify:

- [ ] No `.env` files (with real values) are tracked by git: `git ls-files | grep "\.env" | grep -v example`
- [ ] All three secret values (`JWT_SECRET`, `MFA_ENCRYPTION_KEY`, `AUTH_SECRET`) are different from each other
- [ ] `MFA_ENCRYPTION_KEY` is exactly 64 hex characters (output of `openssl rand -hex 32`)
- [ ] `JWT_SECRET` and `AUTH_SECRET` are ≥32 characters (64-char hex recommended)
- [ ] Railway variables are marked as Secret (masked in logs)
- [ ] Admin panel seed was run exactly once per environment

---

## Configuration Dependencies

Variables that depend on other variables or must be set in a specific order:

```
1. Generate secrets (JWT_SECRET, MFA_ENCRYPTION_KEY, AUTH_SECRET)
   → independent, can generate all at once

2. Create MongoDB Atlas cluster
   → provides MONGODB_URI

3. Create Cloudflare R2 bucket + API token + CDN domain
   → provides R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_URL

4. Create Resend account + verify domain
   → provides RESEND_API_KEY

5. Deploy backend to Railway (requires all backend env vars above)
   → provides Railway public URL (e.g., mega-portfolio-backend.up.railway.app)

6. Run seed script (requires MONGODB_URI + ADMIN_EMAIL + ADMIN_PASSWORD)
   → creates the first admin user

7. Update apps/admin/vercel.json with Railway backend URL

8. Deploy web to Vercel
   → requires NEXT_PUBLIC_API_URL = Railway URL

9. Deploy admin to Vercel
   → requires vercel.json already updated with Railway URL
   → no Vercel env vars needed

10. Configure custom domains (can happen in parallel with steps 8-9)
    → update CORS_ORIGINS, FRONTEND_URL, ADMIN_URL in Railway to use custom domains
    → update AUTH_URL in Vercel to custom web domain
    → update NEXT_PUBLIC_API_URL in Vercel to custom API domain
    → redeploy all three if URLs changed
```

---

## Summary: Minimum Required Before First Deployment

Railway must have these before the backend will start:
1. `MONGODB_URI`
2. `JWT_SECRET`
3. `MFA_ENCRYPTION_KEY`

Vercel (web) must have this before the web app will function:
1. `AUTH_SECRET`
2. `NEXT_PUBLIC_API_URL` (backend URL)

Admin panel needs `apps/admin/vercel.json` updated before deploying.
