# Known Limitations

**Last updated:** 2026-12-02 (Phase 9A.2)

## Security

*(No open security limitations — all Phase 6–9A items have been resolved.)*

### Resolved in Phase 9A.2

| Item | Resolution |
|------|-----------|
| TOTP secrets stored as plaintext base32 in MongoDB | **FIXED (Phase 9A.2):** `mfaSecret` is now encrypted with AES-256-GCM before storage. Key: `MFA_ENCRYPTION_KEY` (64-char hex, 32 bytes). Wire format: `v1:<iv_hex>:<authtag_hex>:<ciphertext_hex>`. Legacy plaintext records are auto-detected by the absence of the `v1:` prefix and remain readable without re-encryption. New enrollments and updates always store encrypted secrets. Tamper detection via GCM auth tag. |

### Resolved in Phase 7–8

| Item | Resolution |
|------|-----------|
| Magic-byte validation was client-assisted | **FIXED (Phase 8):** `/media/confirm` now fetches the first 32 bytes from R2 via `GetObjectCommand` with `Range: bytes=0-31` and validates server-side. Client header used only as fallback when R2 credentials are not configured. |
| MFA backup codes stored in plaintext | **FIXED (Phase 7):** Backup codes are bcrypt-hashed before storage. Verification uses `bcrypt.compare`; legacy plaintext codes are detected by the absence of a `$2` prefix and compared directly for backward compatibility. |
| No seed script for admin users | **FIXED (Phase 7):** `apps/backend/src/scripts/seed-admin.ts` creates the initial `super_admin` from env vars (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`). Idempotent — will not overwrite an existing account. |
| No audit log writes | **FIXED (Phase 7):** `auditService.log()` is wired into projects, blog, skills, experience, services CRUD and auth login/logout. |
| Expired refresh tokens accumulate | **FIXED (Phase 7):** Two TTL indexes on `RefreshTokenModel` — `expiresAt` with 1-day grace, `revokedAt` with 30-day sparse index. MongoDB auto-removes documents. |
| Booking creation sends no email | **FIXED (Phase 7):** Pending email sent on creation, confirmed email on approval, cancelled email on cancellation. |

---

## Functionality

### Web App Uses Static Data Fallback
**Limitation:** `getAllProjects()` and `getAllPosts()` in `apps/web` fall back to static data files when the backend API is unreachable.

**Impact:** Offline builds still deploy, but content shown may lag behind the live database.

**Future fix:** Use Next.js ISR (`revalidate`) with a live backend as the primary source; remove static data once the backend is consistently available.

---

### Blog Editor Is a Plain Markdown Textarea
**Limitation:** The admin blog form uses a plain `<textarea>` for content, with a live markdown preview panel (toggled via EN/AR buttons, Phase 8). There is no WYSIWYG editor.

**Impact:** Authors must write raw Markdown; no toolbar or formatting shortcuts.

**Future fix:** Integrate TipTap (`@tiptap/react`, `@tiptap/starter-kit`) for a rich-text editor experience with Markdown export.

---

## Infrastructure

### Single-Region Deployment
**Limitation:** No multi-region or CDN edge setup is configured beyond Cloudflare R2 for media.

**Impact:** Latency for users far from the primary deployment region.

**Future fix:** Use Cloudflare Workers for API edge caching or deploy to multiple regions via platform (e.g. Fly.io multi-region).
