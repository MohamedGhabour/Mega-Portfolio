# Production Security Checklist

**Mega Portfolio — Pre-launch security verification.**  
Each item must be checked before the application handles real traffic.

---

## Authentication & Authorization

- [ ] **Admin TOTP verified end-to-end** — Log in with email+password+TOTP. Confirm that password alone (without TOTP code) is rejected with a clear error at the TOTP step.

- [ ] **Access token in memory only** — Inspect browser DevTools → Application → Local Storage and Session Storage on `admin.domain.com`. Neither should contain any JWT or session token. Access token lives in the admin SPA's module-level memory (`apps/admin/src/store/auth.ts`).

- [ ] **Refresh token is httpOnly** — DevTools → Application → Cookies on `admin.domain.com`. The `admin_refresh_token` cookie must have `HttpOnly`, `Secure`, and `SameSite=Strict` flags set. The cookie must NOT be accessible via `document.cookie`.

- [ ] **Token path scoped correctly** — The refresh token cookie's `Path` attribute must be `/api/v1/auth/admin`, not `/`. Confirm in DevTools → Cookies.

- [ ] **Authorization is server-side** — Verify that calling protected backend endpoints directly with `curl` (bypassing the admin UI) returns `401 Unauthorized` without a valid access token, regardless of what the UI shows or hides.

- [ ] **Admin endpoints unreachable without auth** — `curl -X GET https://api.domain.com/api/v1/admin/projects` returns `401`. No admin data is served without authentication.

- [ ] **No cross-role privilege escalation** — Visitor auth (NextAuth) cannot access admin endpoints. Admin auth cannot access visitor-only endpoints (if any). Roles are enforced server-side.

---

## Transport Security

- [ ] **HTTPS enforced on all origins** — All three domains redirect HTTP → HTTPS. Test:
  ```bash
  curl -I http://mohamed-ghabour.info       # Must redirect to HTTPS
  curl -I http://admin.mohamed-ghabour.info  # Must redirect to HTTPS
  curl -I http://api.mohamed-ghabour.info    # Must redirect or refuse
  ```

- [ ] **HSTS header present on web and admin** — Response headers include `Strict-Transport-Security`. Vercel sets this automatically.

- [ ] **TLS 1.2+ only** — Cloudflare's default minimum is TLS 1.2. Verify in Cloudflare → SSL/TLS → Edge Certificates → Minimum TLS Version.

- [ ] **No mixed content** — All page assets load over HTTPS. Browser console shows no mixed-content warnings.

---

## Secrets & Configuration

- [ ] **No secrets in git history** — Run:
  ```bash
  git log --all --oneline | head -20
  git grep -i "secret\|password\|api_key\|private_key" -- "*.env*"
  ```
  No `.env` files with real secrets should appear.

- [ ] **`.env` files not in repository** — Confirm `.gitignore` excludes all `.env` files except `.env.example`:
  ```bash
  git ls-files | grep "\.env"
  ```
  Should show only `.env.example` files.

- [ ] **Different secrets for each key** — `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `MFA_ENCRYPTION_KEY` must be three different values. Reusing the same value defeats the purpose.

- [ ] **Secrets are ≥ 32 characters** — The Zod schema enforces minimum length at startup, but verify that the generated values in Railway are 64-character hex strings (not shorter).

- [ ] **Railway variables marked as Secret** — In Railway dashboard → Variables, sensitive values (`MONGODB_URI`, `JWT_SECRET`, `MFA_ENCRYPTION_KEY`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `RESEND_API_KEY`) should be marked as Secret (masked in logs).

---

## MFA Security

- [ ] **TOTP secrets encrypted at rest** — Confirm that `mfaSecret` values in the MongoDB `users` collection start with `v1:` (the AES-256-GCM envelope format). Use Atlas UI → Collections → `users` and inspect any admin document's `mfaSecret` field (requires enabling `select: true` in a one-off query or using Atlas Data Explorer).

- [ ] **`MFA_ENCRYPTION_KEY` is 64 hex chars** — Verify the value set in Railway is exactly 64 characters and all are valid hex (`[0-9a-f]`). The backend Zod schema rejects the wrong format at startup.

- [ ] **TOTP backup codes are bcrypt-hashed** — Backup codes in `mfaBackupCodes` array start with `$2` (bcrypt prefix). Plaintext backup codes must not appear in the database.

---

## File Upload Security

- [ ] **Magic-byte validation active** — The `/api/v1/media/confirm` endpoint validates file content against magic bytes, not just the declared MIME type. A PHP file uploaded with `Content-Type: image/jpeg` must be rejected. Test:
  ```bash
  # Create a fake image (PHP header disguised as JPEG)
  printf '<?php echo "test"; ?>' > fake.php
  # Attempt to upload — should fail at confirmation step
  ```

- [ ] **File size limits enforced** — Oversized uploads are rejected at the presigned URL request stage.

- [ ] **R2 bucket not publicly writable** — Verify R2 CORS policy only allows `GET`, `PUT`, `HEAD` from `https://admin.domain.com`. Public writes from arbitrary origins must be blocked.

- [ ] **Presigned URLs are single-use with TTL** — Each presigned upload URL expires after a short window (default R2 behavior: 15 minutes). Verify that the URL cannot be reused after the TTL.

---

## Input Validation & Injection

- [ ] **API validates all input server-side** — The backend uses `express-validator` or Zod middleware. Sending malformed JSON, oversized payloads, or unexpected field types returns `400 Bad Request`, not `500`.

- [ ] **MongoDB injection not possible** — Query inputs are parameterized via Mongoose. Sending `{"$gt": ""}` as a filter value must not bypass authentication or return unexpected data.

- [ ] **No reflected XSS in admin** — The admin markdown preview in `BlogFormPage.tsx` escapes HTML (`&`, `<`, `>`) before passing through the markdown renderer. No `<script>` tags in content should execute.

- [ ] **Content-Type enforced on API responses** — All API responses include `Content-Type: application/json`. Browsers won't sniff them as HTML.

---

## CORS

- [ ] **CORS restricted to known origins** — `curl -H "Origin: https://evil.com" https://api.domain.com/api/v1/projects` must NOT return `Access-Control-Allow-Origin: https://evil.com`.

- [ ] **`CORS_ORIGINS` includes both prod domains** — Verify Railway has:
  ```
  CORS_ORIGINS=https://mohamed-ghabour.info,https://admin.mohamed-ghabour.info
  ```
  Not the localhost defaults.

- [ ] **Preflight requests succeed for allowed origins** — `OPTIONS` preflight from admin domain returns `204` with correct CORS headers.

---

## Rate Limiting & Abuse

- [ ] **Auth endpoints are rate-limited** — The login endpoint (`POST /api/v1/auth/admin/login`) returns `429 Too Many Requests` after repeated failed attempts. Check `express-rate-limit` configuration in backend routes.

- [ ] **Contact/booking forms are rate-limited** — Prevent spam submission.

- [ ] **Health endpoint is public but non-sensitive** — `GET /health` returns service status without exposing internal details (no stack traces, no env vars, no database credentials).

---

## Admin Panel Access

- [ ] **Admin panel not indexed by search engines** — `https://admin.domain.com/robots.txt` should disallow all crawlers, or the admin Vercel project should have no-index headers. Alternatively, restrict access via Vercel password protection.

- [ ] **Admin panel loads only over HTTPS** — HTTP access to admin domain redirects to HTTPS.

- [ ] **Login page has no "remember me" or persistent session options** — Sessions expire with the access token (15m); refresh token extends to 30 days via secure cookie, but no persistent storage.

---

## Dependency & Supply Chain

- [ ] **No critical CVEs in dependencies** — Run:
  ```bash
  pnpm audit --severity critical
  ```
  No critical vulnerabilities should be reported.

- [ ] **`pnpm-lock.yaml` committed** — Lockfile ensures reproducible installs. Verify it's in git.

- [ ] **Node version pinned** — `.nvmrc` at repo root specifies `22`. All three deployment targets (Railway, Vercel ×2) use Node 22.

---

## Post-Deployment Security Verification

After completing the above checklist, run the smoke tests in [`POST_DEPLOYMENT_SMOKE_TESTS.md`](./POST_DEPLOYMENT_SMOKE_TESTS.md) with a focus on the security-relevant cases:
- Unauthenticated access to protected resources returns 401
- Cookie flags are set correctly
- File upload validation rejects malformed files
