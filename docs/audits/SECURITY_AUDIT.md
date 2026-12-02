# Security Audit

**Date:** 2026-12-02

## Authentication & Session Management

### Admin Two-Step Auth
- Step 1: `POST /api/v1/auth/admin/login` — email + password → returns `tempToken` (JWT, 5 min, `type: 'admin_temp'`)
- Step 2: `POST /api/v1/auth/admin/mfa` — `tempToken` + TOTP code → access token (15 min) + httpOnly refresh cookie (7 days)
- Temp token type claim (`admin_temp`) is verified in Step 2 before TOTP; a raw access token cannot be reused as a temp token.

### Cookie Security
| Attribute | Admin Cookie | Visitor Cookie |
|-----------|-------------|----------------|
| `httpOnly` | true | true |
| `secure` | true in production | true in production |
| `sameSite` | strict | strict |
| `path` | `/api/v1/auth/admin` | `/api/v1/auth/visitor` |
| `maxAge` | 7 days | 7 days |

Path scoping ensures the admin cookie is only sent on admin auth routes.

### Refresh Token Rotation
- Each `POST /api/v1/auth/admin/refresh` call:
  1. Validates old token against DB (not revoked, not expired, within 8h inactivity)
  2. Revokes old `RefreshToken` record
  3. Issues new token (hashed and stored in DB)
  4. Sets new httpOnly cookie on the response
- If the same token is replayed after rotation, it fails because `revokedAt` is set.

### Brute-Force Lockout
- 5 failed password attempts → 15-minute lockout (`lockedUntil` field on User)
- Lockout is checked **before** bcrypt.compare to short-circuit locked accounts
- Timing attack normalization: `fakeHash` used when user not found so bcrypt always runs

### Access Token Storage
- Access tokens live in a plain JS object (`apps/admin/src/store/auth.ts`)
- Never written to `localStorage`, `sessionStorage`, or any cookie
- Lost on page reload — `ProtectedLayout` re-fetches via refresh cookie on mount

## Authorization

- `requireAuth` middleware: verifies `Authorization: Bearer <token>` JWT signature
- `requireRole` middleware: checks `payload.role` against allowed roles array
- UI access controls (hiding buttons, menus) are UX only — not relied upon for security
- Admin panel has zero direct MongoDB access; every write goes through backend APIs with role checks

## Input Validation

- All request bodies parsed through Zod schemas before reaching handlers
- Zod errors mapped to `400 VALIDATION_ERROR` with field-level details
- File upload keys validated with regex (`/^[a-zA-Z0-9/_.\-]+$/`) + path traversal check (`'..'` denied)
- Contact form email confirmed via Zod `.email()` validator

## Privacy

- Visitor IP addresses are SHA-256 hashed before storing in `ContactModel.ipAddress`
- Raw IPs never reach MongoDB
- Password hashes use bcrypt (cost 12); stored only in `passwordHash` (selected with `+passwordHash`)
- MFA secrets stored in `mfaSecret` (selected with `+mfaSecret`)

## File Upload Security

- Client sends first 16 bytes of file as base64 in `fileHeader` field of `/media/confirm`
- Server verifies magic bytes against declared `mimeType` before creating `MediaAsset` record
- If validation fails, no DB record is created; the R2 object is orphaned (cleaned up by lifecycle rule)
- **Known limitation**: server trusts client-sent header, not a server-side R2 download. Documented in KNOWN_LIMITATIONS.md.

## Rate Limiting

| Endpoint group | Window | Max requests |
|----------------|--------|-------------|
| Global | 1 min | 100 |
| Auth (`/auth/*`) | 15 min | 10 |
| Contact (`POST /contact`) | 1 hr | 5 |
| Booking (`POST /bookings`) | 1 hr | 10 |
| Upload (`/media/upload-url`) | 1 min | 20 |

## Error Handling

- Unhandled errors: HTTP 500 with generic message only; stack trace pino-logged server-side
- `AppError` subclasses: HTTP status + machine-readable `code`, no internal detail
- Zod errors: 400 with field paths — no internal state exposed

## Infrastructure

- `helmet()` sets security headers (CSP, HSTS, X-Frame-Options, etc.)
- `trust proxy: 1` — required for rate limiting to use real client IP via `X-Forwarded-For`
- CORS: explicit `origin` allowlist from `CORS_ORIGINS` env var; `credentials: true`
- No secrets committed to git — `.env` files in `.gitignore`; `.env.example` files document shape only
