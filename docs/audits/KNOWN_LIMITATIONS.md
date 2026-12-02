# Known Limitations

**Date:** 2026-12-02

## Security

### File Upload Magic-Byte Validation
**Limitation:** The `/media/confirm` endpoint validates magic bytes from a client-sent `fileHeader` field (first 16 bytes of the file, base64-encoded). The server does **not** download the object from R2 to perform server-side validation.

**Risk:** A malicious client could upload arbitrary content to R2 (bypassing the presigned URL's content-type restriction is non-trivial but possible), then send a spoofed `fileHeader` that passes magic-byte checks.

**Mitigation:** Presigned URLs from R2 restrict the `Content-Type` header; the R2 object can only be uploaded with the declared MIME type. Magic-byte check provides a defence-in-depth layer against client-side manipulation.

**Future fix:** Add a background job or webhook that downloads the uploaded object and re-validates magic bytes server-side, then sets `verifiedAt` on the `MediaAsset` record.

---

### MFA Backup Codes Stored in Plaintext
**Limitation:** `mfaBackupCodes` are stored as plaintext strings in MongoDB (selected with `+mfaBackupCodes`).

**Risk:** A database breach exposes backup codes that can be used for account recovery.

**Future fix:** Hash backup codes with bcrypt before storage; compare on use like passwords.

---

### No Seed Script for Admin Users
**Limitation:** There is no CLI seed command to create the initial `super_admin` account. First-run setup requires direct MongoDB access.

**Future fix:** Add `scripts/seed-admin.ts` that reads credentials from env vars and upserts the initial user.

---

## Functionality

### Web App Uses Static Data Fallback
**Limitation:** `getAllProjects()` and `getAllPosts()` in `apps/web` fall back to static data files when the backend API is unreachable. The static data is seeded at build time and may become stale.

**Impact:** Offline builds still deploy, but content shown may lag behind the live database.

**Future fix:** Use Next.js ISR (`revalidate`) with a live backend as the primary source; remove static data once the backend is consistently available.

---

### No Email for Booking Confirmations
**Limitation:** Booking creation (`POST /bookings`) does not send a confirmation email to the visitor.

**Impact:** Visitors receive no email confirmation after booking a slot.

**Future fix:** Add `sendEmail` call in `bookingsRouter.post('/')` after successful `BookingModel.create`.

---

### Blog Post Content Is a Placeholder
**Limitation:** `BlogPostPage` displays a placeholder message instead of real content. The `IBlogPost.content` field exists in the type but is not rendered.

**Impact:** Blog posts show excerpt only.

**Future fix:** Add a markdown/MDX renderer and populate `content` from the backend.

---

## Infrastructure

### No Refresh Token Cleanup Job
**Limitation:** Expired and revoked `RefreshToken` documents accumulate in MongoDB. There is a TTL index on `expiresAt` but `revokedAt` documents before expiry are not cleaned.

**Future fix:** A MongoDB TTL index on `revokedAt` (e.g. 30-day grace) or a cron job to prune `{ revokedAt: { $exists: true }, revokedAt: { $lt: 30 days ago } }`.

---

### No Audit Log Writes
**Limitation:** The `auditRouter` and `audit.router.ts` expose audit log read endpoints, but no backend action currently writes to the audit log collection.

**Future fix:** Add an `auditService.log()` call in admin CRUD operations (create/update/delete on projects, blog, etc.).

---

### Single-Region Deployment
**Limitation:** No multi-region or CDN edge setup is configured beyond Cloudflare R2 for media.

**Impact:** Latency for users far from the primary deployment region.

**Future fix:** Use Cloudflare Workers for API edge caching or deploy to multiple regions via platform (e.g. Fly.io multi-region).
