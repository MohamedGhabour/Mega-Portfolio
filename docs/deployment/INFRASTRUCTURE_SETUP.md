# Infrastructure Setup

**Phase 9A — Pre-deployment configuration guide.**  
No resources are created during this phase. This document describes exact setup steps.

---

## 1. MongoDB Atlas

### Account & Cluster

1. Create account at [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a new **Project** named `mega-portfolio`
3. Create a **Cluster**:
   - **Tier:** M0 (free, development) or M10+ (production SLA)
   - **Provider:** AWS (recommended) or GCP
   - **Region:** Closest to Railway deployment region
   - **Name:** `mega-portfolio-cluster`

### Database User

4. Database Access → Add New Database User:
   - **Authentication:** Password
   - **Username:** `mega-portfolio-app`
   - **Password:** Generate secure password (save it — goes into `MONGODB_URI`)
   - **Role:** `readWrite` on database `mega-portfolio`

### Network Access

5. Network Access → Add IP Address:
   - For Railway: add `0.0.0.0/0` (allow all) — Railway's IPs are dynamic
   - Or use Railway's static IP feature (requires paid Railway plan) and allowlist only that IP

### Connection String

6. Clusters → Connect → Drivers → Copy connection string:
   ```
   mongodb+srv://mega-portfolio-app:<password>@mega-portfolio-cluster.xxxxx.mongodb.net/mega-portfolio?retryWrites=true&w=majority
   ```
   This is the value for `MONGODB_URI` in Railway.

### Indexes

Mongoose creates indexes on first connection. For production, verify these exist in Atlas → Collections → Indexes:

| Collection | Index | Type |
|------------|-------|------|
| `users` | `email` | Unique |
| `projects` | `slug` | Unique |
| `projects` | `deletedAt`, `status` | Compound |
| `blogposts` | `slug` | Unique |
| `refreshtokens` | `tokenHash` | Unique |
| `refreshtokens` | `expiresAt` | TTL (expireAfterSeconds: 86400) |
| `refreshtokens` | `revokedAt` | Sparse TTL (expireAfterSeconds: 2592000) |

> TTL indexes are created by Mongoose model registration automatically on startup. Verify them in Atlas after first backend startup.

---

## 2. Cloudflare R2

### Account Setup

1. Log in to [cloudflare.com](https://cloudflare.com)
2. Navigate to **R2 Object Storage** → Create bucket
3. **Bucket name:** `mega-portfolio-media`
4. **Location:** Automatic (global)

### Public Access

5. R2 → `mega-portfolio-media` → Settings → Public Access:
   - Enable public access
   - **Custom domain:** `cdn.mohamed-ghabour.info`
   - Add CNAME in Cloudflare DNS:
     ```
     CNAME  cdn  <bucket-id>.r2.cloudflarestorage.com
     ```

### API Token

6. Cloudflare dashboard → My Profile → API Tokens → Create Token:
   - **Template:** R2 Object Storage API Token  
   - **Permissions:** Object Read & Write on bucket `mega-portfolio-media`
   - Copy **Token ID** → `R2_ACCESS_KEY_ID`
   - Copy **Token Secret** → `R2_SECRET_ACCESS_KEY`
   - Copy **Account ID** (shown in R2 overview) → `R2_ACCOUNT_ID`

### CORS Policy

7. R2 → `mega-portfolio-media` → Settings → CORS:
   ```json
   [
     {
       "AllowedOrigins": [
         "https://admin.mohamed-ghabour.info"
       ],
       "AllowedMethods": ["GET", "PUT", "HEAD"],
       "AllowedHeaders": ["*"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
   > Only the admin panel uploads files directly to R2 via presigned PUT URLs.

---

## 3. Resend (Email)

1. Create account at [resend.com](https://resend.com)
2. **Domains** → Add domain → `mohamed-ghabour.info`
3. Add the DNS records Resend provides (SPF, DKIM, DMARC):
   ```
   TXT   @         v=spf1 include:amazonses.com ~all
   CNAME resend._domainkey  <resend-dkim-value>.resend.com
   TXT   _dmarc    v=DMARC1; p=none; rua=mailto:...
   ```
4. **API Keys** → Create API key with `Sending access`
5. Copy key → `RESEND_API_KEY` in Railway
6. Set `EMAIL_FROM=hello@mohamed-ghabour.info` in Railway

### Email Templates in Use

| Trigger | Template | Recipient |
|---------|----------|-----------|
| Booking created | `bookingPendingTemplate` | Visitor |
| Booking confirmed | `bookingConfirmedTemplate` | Visitor |
| Booking cancelled | `bookingCancelledTemplate` | Visitor |
| Password reset request | `passwordResetTemplate` | Admin |
| Contact form | `contactConfirmationTemplate` | Visitor |

---

## 4. Railway

1. Create account at [railway.app](https://railway.app)
2. New Project → Deploy from GitHub
3. Connect GitHub → Select `mega-portfolio` repo
4. Configure the service per [`RAILWAY_CONFIGURATION.md`](./RAILWAY_CONFIGURATION.md)
5. Add all required environment variables
6. Railway auto-deploys on push to `main`

### Railway Regions

Select the region closest to your MongoDB Atlas cluster region:
- Atlas on `us-east-1` → Railway `us-east`
- Atlas on `eu-west-1` → Railway `eu-west`

---

## 5. Vercel

1. Create account at [vercel.com](https://vercel.com)
2. Import Git Repository → `mega-portfolio`
3. Create **two separate projects** (web and admin)
4. Configure each per [`VERCEL_CONFIGURATION.md`](./VERCEL_CONFIGURATION.md)
5. Set environment variables in each project's dashboard

### Vercel Teams

If the portfolio is owned by a team, create a Vercel team and deploy both projects under it.

---

## 6. DNS & Custom Domains

Assumes domain `mohamed-ghabour.info` is managed in Cloudflare.

### Required DNS Records

| Type | Name | Value | Purpose |
|------|------|-------|---------|
| `A` | `@` | `76.76.21.21` | Web (Vercel) |
| `CNAME` | `www` | `cname.vercel-dns.com` | Web redirect |
| `CNAME` | `admin` | `cname.vercel-dns.com` | Admin (Vercel) |
| `CNAME` | `api` | `<service>.railway.app` | Backend (Railway) |
| `CNAME` | `cdn` | `<bucket>.r2.cloudflarestorage.com` | R2 media |

### SSL/TLS

All domains use Cloudflare's SSL termination (`Full (strict)` mode recommended). Vercel and Railway provide their own SSL; Cloudflare proxies in front add an additional TLS layer.

If using Cloudflare Proxy (orange cloud) for `api.mohamed-ghabour.info`:
- Set `SSL/TLS mode` to **Full** (not Strict, as Railway's certs are managed separately)

For `cdn.mohamed-ghabour.info` (R2):
- Cloudflare Proxy enabled by default for R2 custom domains

---

## 7. Google OAuth (Optional — Visitor Sign-In)

Visitor sign-in on the web app uses Google OAuth. Admin authentication is completely separate (custom JWT + TOTP).

1. [Google Cloud Console](https://console.cloud.google.com) → Create Project
2. APIs & Services → Credentials → Create OAuth 2.0 Client ID
3. Application type: **Web application**
4. Authorized origins: `https://mohamed-ghabour.info`
5. Authorized redirect URIs: `https://mohamed-ghabour.info/api/auth/callback/google`
6. Copy **Client ID** → `AUTH_GOOGLE_ID` in Vercel (web project)
7. Copy **Client Secret** → `AUTH_GOOGLE_SECRET` in Vercel (web project)

> If Google OAuth is not configured (`AUTH_GOOGLE_ID` empty), the visitor sign-in page renders but authentication will fail silently. The rest of the site remains fully functional.

---

## Accounts Summary

| Service | Required | URL |
|---------|----------|-----|
| MongoDB Atlas | Yes | cloud.mongodb.com |
| Cloudflare (domain + R2) | Yes | cloudflare.com |
| Resend | Yes (for email) | resend.com |
| Railway | Yes (backend) | railway.app |
| Vercel | Yes (web + admin) | vercel.com |
| Google Cloud Console | Optional (visitor auth) | console.cloud.google.com |
