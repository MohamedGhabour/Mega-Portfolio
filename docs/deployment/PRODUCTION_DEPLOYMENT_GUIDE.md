# Production Deployment Guide

**Mega Portfolio — Step-by-step first deployment.**  
Follow sections in order. Each section lists prerequisites that must be complete before you start it.

---

## Prerequisites

- [ ] GitHub repository pushed (branch `main` is the deployment target)
- [ ] Domain `mohamed-ghabour.info` registered and DNS managed in Cloudflare
- [ ] All external accounts created (see [`INFRASTRUCTURE_SETUP.md`](./INFRASTRUCTURE_SETUP.md))
- [ ] All secrets generated locally (see secret generation commands in [`ENVIRONMENT_VARIABLE_MATRIX.md`](./ENVIRONMENT_VARIABLE_MATRIX.md))

---

## Step 1 — MongoDB Atlas

**Before:** Account created, cluster provisioned.

1. Create database user `mega-portfolio-app` with `readWrite` on `mega-portfolio` database
2. Add IP allowlist: `0.0.0.0/0` (Railway uses dynamic IPs)
3. Copy the connection string — this is `MONGODB_URI`

**Verify:** Connection string starts with `mongodb+srv://` and includes the database name `mega-portfolio` in the path.

---

## Step 2 — Cloudflare R2

**Before:** Cloudflare account with the domain added.

1. Create bucket `mega-portfolio-media`
2. Enable public access with custom domain `cdn.mohamed-ghabour.info`
3. Create R2 API token with Object Read & Write on this bucket
4. Set R2 CORS policy (allow `https://admin.mohamed-ghabour.info`, methods: GET, PUT, HEAD)

Collect: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`

---

## Step 3 — Resend

**Before:** Resend account created.

1. Add domain `mohamed-ghabour.info` → Resend provides DNS records
2. Add the DNS records in Cloudflare (SPF TXT, DKIM CNAME, DMARC TXT)
3. Wait for domain verification (usually < 10 minutes)
4. Create API key with Sending access

Collect: `RESEND_API_KEY`

---

## Step 4 — Railway (Backend)

**Before:** Railway account created, MongoDB and R2 configured.

### 4a. Create Railway project

1. Railway dashboard → New Project → Deploy from GitHub repo
2. Select `mega-portfolio` repository

### 4b. Configure service settings

In the Railway service → Settings:

| Setting | Value |
|---------|-------|
| Root Directory | `/` |
| Install Command | `pnpm install --frozen-lockfile` |
| Build Command | `pnpm --filter=backend build` |
| Start Command | `node apps/backend/dist/index.js` |

### 4c. Set environment variables

In Railway service → Variables, add all variables from the **Backend** section of [`ENVIRONMENT_VARIABLE_MATRIX.md`](./ENVIRONMENT_VARIABLE_MATRIX.md). Minimum required:

```
NODE_ENV=production
MONGODB_URI=<atlas connection string>
JWT_SECRET=<64-char hex>
JWT_REFRESH_SECRET=<64-char hex, different value>
MFA_ENCRYPTION_KEY=<64-char hex>
CORS_ORIGINS=https://mohamed-ghabour.info,https://admin.mohamed-ghabour.info
FRONTEND_URL=https://mohamed-ghabour.info
ADMIN_URL=https://admin.mohamed-ghabour.info
R2_ACCOUNT_ID=<cloudflare account id>
R2_ACCESS_KEY_ID=<r2 key id>
R2_SECRET_ACCESS_KEY=<r2 key secret>
R2_BUCKET_NAME=mega-portfolio-media
R2_PUBLIC_URL=https://cdn.mohamed-ghabour.info
RESEND_API_KEY=<resend api key>
EMAIL_FROM=hello@mohamed-ghabour.info
```

### 4d. Add custom domain

1. Railway service → Settings → Networking → Add Custom Domain
2. Enter: `api.mohamed-ghabour.info`
3. Railway shows a CNAME target — add it in Cloudflare DNS:
   ```
   CNAME  api  <railway-cname-target>
   ```
4. Wait for Railway to verify the domain (up to 5 minutes)

### 4e. Verify deployment

```bash
curl https://api.mohamed-ghabour.info/health
```

Expected response:
```json
{"status":"ok","database":"connected","uptime":42}
```

If `database` is `"disconnected"`, check `MONGODB_URI` and MongoDB network allowlist.

---

## Step 5 — Database First-Run

**Before:** Backend is running and responding to `GET /health` with `database: connected`.

The backend uses Mongoose, which creates all indexes automatically on first connection. No manual migration script is needed. However, an **admin user must be seeded** before the admin panel can be used.

### 5a. Seed the admin user

```bash
# From monorepo root (locally, with production env vars set)
pnpm --filter=backend seed:admin
```

> This creates the first admin user. Run once only. If the admin user already exists in the database, the seed script exits safely without duplicating.

**What the seed does:**
- Creates one admin user with the credentials you specify
- Hashes the password with bcrypt
- Generates and encrypts a TOTP secret
- Returns the TOTP QR code / provisioning URI

### 5b. Configure TOTP authenticator

Using the QR code or URI from the seed output:
1. Open Google Authenticator, Authy, or any TOTP app
2. Add account → Scan QR code (or enter manual key)
3. Verify by logging into the admin panel once deployment is complete

> **Important:** Store the TOTP backup codes in a password manager. If the authenticator app is lost, recovery requires direct database access.

---

## Step 6 — Vercel (Web App)

**Before:** Backend URL is confirmed working.

### 6a. Create Vercel project for the web app

1. Vercel → New Project → Import Git Repository → `mega-portfolio`
2. Configure:
   - Framework Preset: **Next.js**
   - Root Directory: `apps/web`
   - Install Command: `cd ../.. && pnpm install --frozen-lockfile`
   - Build Command: `pnpm build`
3. Add environment variables (see **Website** section in [`ENVIRONMENT_VARIABLE_MATRIX.md`](./ENVIRONMENT_VARIABLE_MATRIX.md)):
   ```
   NEXT_PUBLIC_API_URL=https://api.mohamed-ghabour.info
   NEXT_PUBLIC_SITE_URL=https://mohamed-ghabour.info
   AUTH_SECRET=<64-char hex>
   AUTH_URL=https://mohamed-ghabour.info
   ```
4. Click **Deploy**

### 6b. Add custom domain

1. Vercel project → Settings → Domains
2. Add `mohamed-ghabour.info`
3. Add `www.mohamed-ghabour.info` → redirect to `mohamed-ghabour.info`
4. Configure DNS in Cloudflare:
   ```
   A      @    76.76.21.21
   CNAME  www  cname.vercel-dns.com
   ```

### 6c. Verify web deployment

Visit `https://mohamed-ghabour.info` — the portfolio home page should load with content from the backend.

---

## Step 7 — Vercel (Admin Panel)

**Before:** Backend URL confirmed, `apps/admin/vercel.json` has the correct Railway URL.

### 7a. Update `apps/admin/vercel.json`

Open [`apps/admin/vercel.json`](../../apps/admin/vercel.json) and replace `REPLACE_WITH_RAILWAY_URL` with the actual Railway backend URL (e.g., `https://mega-portfolio-backend.up.railway.app` or `https://api.mohamed-ghabour.info`):

```json
{
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "https://api.mohamed-ghabour.info/api/$1"
    },
    { "handle": "filesystem" },
    { "src": "/(.*)", "dest": "/index.html" }
  ]
}
```

Commit this change to `main`:
```bash
git add apps/admin/vercel.json
git commit -m "chore: set production backend URL in admin vercel.json"
git push
```

### 7b. Create Vercel project for the admin panel

1. Vercel → New Project → Import Git Repository → `mega-portfolio`
2. Configure:
   - Framework Preset: **Vite**
   - Root Directory: `apps/admin`
   - Install Command: `cd ../.. && pnpm install --frozen-lockfile`
   - Build Command: `pnpm build`
   - Output Directory: `dist`
3. No environment variables required for production
4. Click **Deploy**

### 7c. Add custom domain

1. Vercel project → Settings → Domains
2. Add `admin.mohamed-ghabour.info`
3. Configure DNS in Cloudflare:
   ```
   CNAME  admin  cname.vercel-dns.com
   ```

### 7d. Verify admin deployment

1. Visit `https://admin.mohamed-ghabour.info` → should show the login page
2. Log in with admin credentials (email + password from seed step)
3. When prompted for TOTP, enter the 6-digit code from your authenticator app
4. Admin dashboard should load

---

## Step 8 — Post-Deployment Smoke Tests

Run the smoke tests from [`POST_DEPLOYMENT_SMOKE_TESTS.md`](./POST_DEPLOYMENT_SMOKE_TESTS.md).

---

## Step 9 — DNS & SSL Verification

After all custom domains are set up and DNS propagates (up to 48 hours, usually < 15 minutes with Cloudflare):

```bash
# Check SSL and response
curl -I https://mohamed-ghabour.info
curl -I https://admin.mohamed-ghabour.info
curl -I https://api.mohamed-ghabour.info/health
curl -I https://cdn.mohamed-ghabour.info
```

All should return `HTTP/2 200` (or `301` for www redirect).

---

## Deployment Order Summary

```
MongoDB Atlas  →  Cloudflare R2  →  Resend
                      ↓
                  Railway (backend)
                      ↓
              [seed admin user locally]
                      ↓
         Vercel (web)    Vercel (admin)
                      ↓
            POST_DEPLOYMENT_SMOKE_TESTS
```

---

## Re-deployment (CI/CD)

After the initial setup, all three services auto-deploy on push to `main`:
- **Railway** — detects push, runs build + start commands
- **Vercel (web)** — detects push to `main`, runs `next build`
- **Vercel (admin)** — detects push to `main`, runs `vite build`

No manual steps are required for subsequent deployments.

---

## Rollback

**Backend (Railway):** Railway keeps the last 3 deployments. Use Railway dashboard → Deployments → Roll back to previous.

**Web / Admin (Vercel):** Vercel keeps all previous deployments. Use Vercel dashboard → Deployments → Promote to Production.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| `/health` returns 503 | MongoDB not reachable | Check `MONGODB_URI` and Atlas network allowlist |
| Admin login fails with 401 | Backend not receiving cookies | Verify `vercel.json` proxy routes; check `CORS_ORIGINS` includes admin domain |
| Admin login fails with TOTP error | Wrong TOTP code | Ensure device clock is synced (NTP); TOTP is time-sensitive |
| Web app shows no data | `NEXT_PUBLIC_API_URL` wrong | Update env var in Vercel and redeploy |
| File uploads fail | R2 credentials wrong or CORS | Check R2 env vars; verify CORS allows admin domain |
| Email not sending | `RESEND_API_KEY` invalid or domain unverified | Check Resend dashboard for domain verification status |
