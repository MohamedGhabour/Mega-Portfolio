# Environment Variable Matrix

**Last verified:** 2026-12-02 (Phase 9A.2 — MFA encryption implemented, JWT_REFRESH_SECRET removed)  
Every variable traced to actual source-code usage. No variable is invented or assumed.

---

## Audit Methodology

Variables were located by searching all three apps for:
- `process.env[` / `process.env.` (backend, web, vite.config.ts)
- `import.meta.env` / `VITE_` (admin — none found in `src/`)
- `z.object(` Zod schemas
- `next-auth` implicit environment handling (AUTH_SECRET, AUTH_URL are read by the library directly)

---

## 1. Railway — Backend (`apps/backend`)

**Source of truth:** [`apps/backend/src/config.ts`](../../apps/backend/src/config.ts)  
**Validation:** Zod schema; missing required vars cause `process.exit(1)` at startup.

| Variable | Required | Secret | Timing | Default | Source-code location | Notes |
|----------|----------|--------|--------|---------|----------------------|-------|
| `NODE_ENV` | No | No | Runtime | `development` | `config.ts` schema; `auth.controller.ts:20,30` | Controls cookie `secure` flag and logging format |
| `PORT` | No | No | Runtime | `4000` | `config.ts` schema | HTTP listen port; Railway usually overrides this |
| `MONGODB_URI` | **Yes** | **Yes** | Runtime | — | `config.ts` schema | Full Atlas connection string including credentials and DB name |
| `JWT_SECRET` | **Yes** | **Yes** | Runtime | — | `config.ts` schema; `auth.service.ts:35,38,89,101` | Signs access tokens (15m) and step-1 temp tokens (5m). Min 32 chars. |
| `JWT_EXPIRES_IN` | No | No | Runtime | `15m` | `config.ts` schema; `auth.service.ts:38` | Access token lifetime |
| `JWT_REFRESH_EXPIRES_IN` | No | No | Runtime | `7d` | `config.ts` schema; `auth.service.ts` (`parseDurationMs`) | Refresh token lifetime. Read by `issueRefreshToken()` to compute `expiresAt`. Accepts format: `<number><s\|m\|h\|d>` (e.g., `7d`, `12h`). |
| `MFA_ENCRYPTION_KEY` | **Yes** | **Yes** | Runtime | — | `config.ts` schema; `auth.service.ts` (encrypt on enroll, decrypt on verify/login) | Encrypts TOTP secrets in MongoDB (AES-256-GCM). Must be exactly 64 lowercase hex characters (32 bytes). Generate: `openssl rand -hex 32`. |
| `R2_ACCOUNT_ID` | No | No | Runtime | `''` | `config.ts` schema; media service | Media uploads silently disabled when blank |
| `R2_ACCESS_KEY_ID` | No | **Yes** | Runtime | `''` | `config.ts` schema; media service | Cloudflare R2 token ID |
| `R2_SECRET_ACCESS_KEY` | No | **Yes** | Runtime | `''` | `config.ts` schema; media service | Cloudflare R2 token secret |
| `R2_BUCKET_NAME` | No | No | Runtime | `mega-portfolio-media` | `config.ts` schema; media service | R2 bucket name |
| `R2_PUBLIC_URL` | No | No | Runtime | `https://cdn.mohamed-ghabour.info` | `config.ts` schema; media service | CDN prefix for public media URLs |
| `CORS_ORIGINS` | No | No | Runtime | `http://localhost:3000,http://localhost:3001` | `config.ts:48` — split on `,` | Comma-separated allowed CORS origins. Production must include both web and admin domains. |
| `RESEND_API_KEY` | No | **Yes** | Runtime | `''` | `config.ts` schema; email service | Email delivery. Silently skipped when blank. |
| `EMAIL_FROM` | No | No | Runtime | `hello@mohamed-ghabour.info` | `config.ts` schema; email service | Sender address for all outbound emails |
| `GOOGLE_CLIENT_ID` | No | No | Runtime | `''` | `config.ts` schema; `auth.service.ts:308,311` | Backend Google OAuth client for verifying visitor ID tokens. Feature disabled when blank. |
| `FRONTEND_URL` | No | No | Runtime | `http://localhost:3000` | `config.ts` schema; `auth.service.ts:276` | Web app base URL used in password reset email links |
| `ADMIN_URL` | No | No | Runtime | `http://localhost:3001` | `config.ts` schema; `auth.service.ts:276` | Admin panel base URL used in password reset email links |
| `GITHUB_USERNAME` | No | No | Runtime | `MohamedGhabour` | `config.ts` schema | GitHub username for profile/stats API |
| `GITHUB_TOKEN` | No | **Yes** | Runtime | `''` | `config.ts` schema | GitHub PAT for higher API rate limits |

### Seed Script Only (not in Zod schema, not read by server)

These are only needed when running `pnpm --filter=backend seed:admin`. They are read directly with `process.env` in `src/scripts/seed-admin.ts`.

| Variable | Required for seed | Source-code location | Notes |
|----------|------------------|----------------------|-------|
| `MONGODB_URI` | **Yes** | `seed-admin.ts:22` | Same as server `MONGODB_URI` |
| `ADMIN_EMAIL` | **Yes** | `seed-admin.ts:23` | Email address for the super_admin account |
| `ADMIN_PASSWORD` | **Yes** | `seed-admin.ts:24` | Min 12 characters |
| `ADMIN_NAME` | No | `seed-admin.ts:25` | Display name; defaults to `'Administrator'` |

---

### Note on `JWT_REFRESH_SECRET` (removed)

**Decision (Phase 9A.2):** `JWT_REFRESH_SECRET` has been **removed** from the Zod schema and all documentation.

Refresh tokens in this codebase are **opaque random tokens** — they are never signed JWTs:

```ts
// auth.service.ts — issueRefreshToken()
const token = crypto.randomBytes(40).toString('hex')
await RefreshTokenModel.create({ tokenHash: hashToken(token), ... })
```

Verification looks up the SHA-256 hash in MongoDB — no signing key is used at any point. The DB-backed opaque design is intentionally more secure than signed JWTs: tokens can be instantly revoked by setting `revokedAt`, regardless of a signing secret.

A signing secret is only needed if refresh tokens were JWTs (self-contained, verifiable without a DB lookup). Since this codebase always validates against the DB, no signing secret is needed and requiring one created a confusing false signal.

---

### Note on `MFA_ENCRYPTION_KEY`

**Implementation (Phase 9A.2):** TOTP secrets are now **encrypted at rest** using AES-256-GCM.

**Key format:** Exactly 64 lowercase hex characters (32 bytes). Generate: `openssl rand -hex 32`.

**Wire format** (`src/shared/utils/mfa-crypto.ts`):
```
v1:<12-byte-iv-hex>:<16-byte-authtag-hex>:<ciphertext-hex>
```

**Legacy compatibility:** Records created before Phase 9A.2 (plaintext base32, no `v1:` prefix) are auto-detected and read without decryption. All new writes are encrypted.

**Tamper detection:** AES-256-GCM includes an authentication tag. If the ciphertext or tag is modified, decryption throws — preventing silent data corruption.

---

## 2. Vercel — Website (`apps/web`)

**Sources verified:** `src/lib/api/client.ts`, `src/app/sitemap.ts`, `src/lib/auth/config.ts`, `src/app/[locale]/contact/page.tsx`

| Variable | Required | Secret | Timing | Default | Source-code location | Notes |
|----------|----------|--------|--------|---------|----------------------|-------|
| `NEXT_PUBLIC_API_URL` | **Yes** | No | Build + Runtime | `http://localhost:4000` | `src/lib/api/client.ts:1`; `src/app/[locale]/contact/page.tsx:38` | Backend API base URL for SSG/ISR data fetching and contact form submission. Despite the `NEXT_PUBLIC_` prefix, this variable is used server-side only (not in browser JS). |
| `NEXT_PUBLIC_SITE_URL` | No | No | Build | `https://mohamed-ghabour.info` | `src/app/sitemap.ts:5` | Used for absolute sitemap URLs. The fallback is the production domain. Set explicitly in production to avoid stale fallback if domain changes. |
| `AUTH_SECRET` | **Yes** | **Yes** | Runtime | — | Read by `next-auth` library automatically | Signs NextAuth session tokens. Required — NextAuth will error on startup without it. Min 32 chars. |
| `AUTH_URL` | No | No | Runtime | Inferred from request | Read by `next-auth` library automatically | Canonical URL for OAuth redirects. Set explicitly to prevent redirect issues with Vercel preview deployments. |
| `AUTH_GOOGLE_ID` | No | No | Runtime | `''` | `src/lib/auth/config.ts:7` | Google OAuth client ID. Provider inactive when blank — sign-in page renders but authentication fails. |
| `AUTH_GOOGLE_SECRET` | No | **Yes** | Runtime | `''` | `src/lib/auth/config.ts:8` | Google OAuth client secret. |

**NextAuth v5 naming:** The app uses `next-auth@5.0.0-beta` which reads `AUTH_SECRET` and `AUTH_URL`. The v4 names `NEXTAUTH_SECRET` and `NEXTAUTH_URL` are accepted as aliases but are not canonical. `.env.example` now uses v5 names.

**`next.config.ts` hardcoded value:** `cdn.mohamed-ghabour.info` is hardcoded in `images.remotePatterns`. This is not an environment variable — changing the CDN hostname requires a code change and redeploy.

---

## 3. Vercel — Admin Panel (`apps/admin`)

**Source verified:** `src/lib/api.ts`, `vite.config.ts`

The admin SPA calls all API endpoints via the **relative path** `/api/v1` (set in `src/lib/api.ts` as `baseURL: '/api/v1'`). There are **zero `import.meta.env` usages** in `src/`. All env vars are build-time concerns.

| Variable | Required | Secret | Timing | Default | Source-code location | Notes |
|----------|----------|--------|--------|---------|----------------------|-------|
| `VITE_API_URL` | No | No | Dev server only | `http://localhost:4000` | `vite.config.ts:14` (proxy target) | Used by Vite dev server proxy only. **Not injected into the browser bundle.** Not used in production builds. The Vercel rewrite in `vercel.json` handles production API proxying instead. |

**Production note:** No environment variables are needed in Vercel for the admin panel. All routing is handled by `apps/admin/vercel.json`.

---

## 4. Local Development

### Backend

Copy `apps/backend/.env.example` to `apps/backend/.env.local` and fill in values.

For local development, only these are required to start the server:
- `MONGODB_URI` (can use a local MongoDB instance)
- `JWT_SECRET` (any 32+ char string)
- `JWT_REFRESH_SECRET` (any 32+ char string, different from JWT_SECRET)
- `MFA_ENCRYPTION_KEY` (any 32+ char string)

All other variables have usable defaults for local development.

### Website

Copy `apps/web/.env.example` to `apps/web/.env.local`.

Minimum required locally:
- `AUTH_SECRET` (any 32+ char string)
- `NEXT_PUBLIC_API_URL=http://localhost:4000` (default)

### Admin

Copy `apps/admin/.env.example` to `apps/admin/.env.local`.

For local development with a non-default backend port, set:
- `VITE_API_URL=http://localhost:YOUR_PORT`

Otherwise no configuration is needed — the default proxy target is `http://localhost:4000`.

---

## 5. Shared External Services

| Service | Variables | Apps that use it |
|---------|-----------|-----------------|
| MongoDB Atlas | `MONGODB_URI` | Backend (server + seed script) |
| Cloudflare R2 | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | Backend |
| Resend | `RESEND_API_KEY`, `EMAIL_FROM` | Backend |
| Google OAuth | `GOOGLE_CLIENT_ID` (backend), `AUTH_GOOGLE_ID` + `AUTH_GOOGLE_SECRET` (web) | Backend (visitor token verification), Web (NextAuth provider) |

**Google OAuth note:** Two different Google OAuth client IDs may be needed:
- `GOOGLE_CLIENT_ID` in Railway (backend): used to verify Google ID tokens from visitors
- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` in Vercel (web): used by NextAuth for the OAuth flow

These may be the same Google Cloud client credential or different ones depending on your Google Cloud setup.

---

## 6. Cross-Application Consistency Requirements

| Requirement | Variables |
|-------------|-----------|
| `CORS_ORIGINS` (backend) must include both app origins | Web domain + admin domain |
| `FRONTEND_URL` (backend) must match web app's public URL | Used in password-reset email links |
| `ADMIN_URL` (backend) must match admin panel's public URL | Used in password-reset email links |
| `NEXT_PUBLIC_API_URL` (web) must point to backend | Backend Railway URL |
| `vercel.json` proxy destination (admin) must point to backend | Same backend Railway URL |

---

## 7. Secret Generation Commands

Run locally. Never store output anywhere committed to Git.

```bash
# JWT_SECRET (access token signing — min 32 chars, 64-char hex recommended)
openssl rand -hex 32

# MFA_ENCRYPTION_KEY (TOTP encryption — must be exactly 64 hex chars)
openssl rand -hex 32

# AUTH_SECRET (NextAuth session signing)
openssl rand -hex 32
```

Each command outputs a 64-character hex string. All three values must be different.

---

## 8. Variables Previously Declared But Unused (all resolved)

| Variable | App | Status | Explanation |
|----------|-----|--------|-------------|
*(All previously unused variables have been resolved — see notes above.)*

---

## 9. Variables Used But Previously Undocumented

| Variable | App | Where used |
|----------|-----|-----------|
| `NEXT_PUBLIC_SITE_URL` | Web | `src/app/sitemap.ts:5` |
| `FRONTEND_URL` | Backend | `auth.service.ts:276` (password reset email link) |
| `ADMIN_URL` | Backend | `auth.service.ts:276` (password reset email link) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Backend seed script | `src/scripts/seed-admin.ts` |
