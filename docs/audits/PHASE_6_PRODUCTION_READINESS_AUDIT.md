# Phase 6 — Production Readiness Audit

**Date:** 2026-12-02  
**Scope:** Backend (`apps/backend`), Admin Panel (`apps/admin`), Website (`apps/web`)  
**Result:** All confirmed issues fixed. TypeScript strict-mode clean across all three apps.

---

## Backend Security (A-series)

| ID  | Item | Status | Action |
|-----|------|--------|--------|
| A1  | Cookie flags: httpOnly, secure, sameSite | **Fixed** | Scoped admin cookie to `/api/v1/auth/admin`, visitor to `/api/v1/auth/visitor`. `clearRefreshCookie` now uses dynamic `secure` matching set. |
| A2  | Brute-force lockout checked before bcrypt | **Pass** | Lockout check at line 65 of auth.service.ts precedes bcrypt.compare at line 69. |
| A3  | Temp token type claim `admin_temp` | **Fixed** | Renamed `'temp_mfa'` → `'admin_temp'` in both issue and verify paths. |
| A4  | Refresh token rotation — new token returned to client | **Fixed** | `adminRefresh()` and `visitorRefresh()` now return `newRefreshToken`; controllers call `setRefreshCookie` on each refresh response. |
| A5  | Logout revokes DB record AND clears cookie | **Pass** | `authService.adminLogout()` revokes in DB; `clearRefreshCookie` clears the httpOnly cookie. |
| A6  | Admin-users router mounted in server.ts | **Pass** | Mounted at `/api/v1/admin/users` behind `requireAuth + requireRole(['super_admin'])`. |
| A7  | Audit router mounted in server.ts | **Pass** | Mounted at `/api/v1/admin/audit-log` behind same guards. |
| A8  | Booking rate limiter on `POST /bookings` | **Pass** | `rateLimiter.booking` (10/hr) applied at bookings.router.ts line 69. |
| A9  | Contact IP hashed before storage | **Fixed** | `getHashedIp()` SHA-256 hashes the IP; raw value never reaches MongoDB. |
| A10 | Magic-byte validation on media confirm | **Pass** | `validateMagicBytes(dto.fileHeader, dto.mimeType)` called before `MediaAssetModel.create`. Path traversal check (`dto.key.includes('..')`) also present. |
| A11 | Stack traces not exposed in production | **Pass** | `error-handler.ts` sends only `'Internal server error'` for unhandled errors; stack is pino-logged server-side only. |

## Admin Panel (B-series)

| ID  | Item | Status | Notes |
|-----|------|--------|-------|
| B1  | Axios refresh deduplication | **Pass** | Shared `refreshing: Promise<string> \| null` in api.ts prevents parallel refresh storms. |
| B2  | Two-step login (tempToken in state) | **Pass** | LoginPage.tsx holds tempToken in React state; never persisted. |
| B3  | ProtectedLayout calls refresh on mount | **Pass** | useEffect in ProtectedLayout.tsx fires refresh if no in-memory token. |
| B4  | Vite proxy configured | **Pass** | `vite.config.ts` proxies `/api` → `http://localhost:4000`. |
| B5  | `.env.example` created | **Fixed** | `apps/admin/.env.example` documents `VITE_API_URL`. |

## Website (C-series)

| ID  | Item | Status | Action |
|-----|------|--------|--------|
| C1  | API fetch with static fallback | **Pass** | `getAllProjects()` and `getAllPosts()` fall back to static data on network failure. |
| C2  | Server Components fetch on server | **Pass** | All data fetching in async Server Components. |
| C3  | No secrets in client bundle | **Pass** | Only `NEXT_PUBLIC_*` vars reach the browser. |
| C4  | `dynamicParams = true` on ISR slug pages | **Fixed** | Added to `projects/[slug]/page.tsx` and `blog/[slug]/page.tsx` so slugs added after build are SSR'd on demand. |
| C5  | Sitemap baseUrl from env var | **Fixed** | `sitemap.ts` uses `process.env.NEXT_PUBLIC_SITE_URL` with hardcoded fallback. |
| C6  | robots.ts disallow sensitive paths | **Fixed** | Added `/admin/` to disallow list alongside `/api/` and `/account/`. |

---

## Security Invariants (unchanged)

- Access tokens: in-memory only (`apps/admin/src/store/auth.ts`) — never localStorage
- Admin panel: zero direct DB access — all data via authenticated backend APIs
- Authorization: server-side `requireRole` middleware — UI visibility is not authorization
- File uploads: magic-byte validated on `/media/confirm` before DB record created
- Admin auth: TOTP MFA required — `type: 'admin_temp'` claim enforced before TOTP step
