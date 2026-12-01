# Authentication Module

The auth module handles two distinct authentication systems:
1. **Visitor auth**: Google OAuth → JWT (via Auth.js frontend, verified here)
2. **Admin auth**: Email + Password + TOTP → JWT

---

## Token Architecture

| Token | Issued for | Lifetime | Storage |
|-------|-----------|---------|---------|
| Admin access token | Admin login | 15 minutes | Client memory |
| Admin refresh token | Admin login | 7 days | httpOnly cookie |
| Admin temp token | After correct password, before MFA | 5 minutes | Client memory (MFA page only) |
| Visitor access token | Google sign-in | 15 minutes | Auth.js JWT |
| Visitor refresh token | Google sign-in | 7 days | httpOnly cookie via Auth.js |

### JWT Structure

```typescript
// Admin access token payload
{
  sub: "admin-user-id",
  email: "admin@example.com",
  role: "super_admin" | "editor",
  type: "admin_access",
  iat: number,
  exp: number,
}

// Visitor access token payload
{
  sub: "visitor-user-id",
  email: "visitor@example.com",
  role: "visitor",
  type: "visitor_access",
  googleId: "...",
  iat: number,
  exp: number,
}
```

---

## Visitor Authentication (Google OAuth)

The frontend uses Auth.js to handle the OAuth flow. Auth.js calls the backend to exchange the Google ID token for a backend JWT.

### POST /api/v1/auth/google

```
Request:
{
  "idToken": "eyJhbGc..."  // Google ID token from Auth.js
}

Response 200:
{
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "user": {
      "id": "...",
      "email": "...",
      "name": "...",
      "picture": "..."
    }
  }
}
```

**Backend processing:**
1. Verify the ID token with Google's public keys:
   ```typescript
   import { OAuth2Client } from 'google-auth-library'
   const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
   const ticket = await client.verifyIdToken({ idToken, audience: process.env.GOOGLE_CLIENT_ID })
   const payload = ticket.getPayload()
   ```
2. Extract `email`, `name`, `picture`, `sub` (Google user ID)
3. Find or create a `User` document with `googleId = payload.sub`
4. Issue access + refresh tokens
5. Store refresh token hash in DB (for invalidation)

---

## Admin Authentication

### POST /api/v1/auth/admin/login

```
Request: { email: string, password: string }

Response 200 (MFA required):
{ "status": "mfa_required", "tempToken": "..." }

Response 401 (wrong credentials):
{ "error": { "code": "INVALID_CREDENTIALS", "message": "Invalid email or password" } }
```

**Backend processing:**
1. Find AdminUser by email
2. Check lockout (`loginAttempts >= 5 AND lockedUntil > now`)
3. `bcrypt.compare(password, adminUser.passwordHash)`
4. If wrong: increment `loginAttempts`, set `lockedUntil` if threshold reached
5. If correct: reset `loginAttempts`, issue short-lived `tempToken` (signed JWT, expires 5 min)

### POST /api/v1/auth/admin/mfa

```
Request: { tempToken: string, code: string }

Response 200:
{
  "data": {
    "accessToken": "...",
    "user": { "id": "...", "email": "...", "role": "super_admin" }
  }
}
// + Set-Cookie: refreshToken=...; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth/admin

Response 401:
{ "error": { "code": "INVALID_MFA_CODE", "message": "Invalid or expired MFA code" } }
```

**Backend processing:**
1. Verify `tempToken` signature and expiry
2. Extract `adminUserId` from temp token
3. Load AdminUser, verify MFA is enrolled
4. `otpauth.TOTP.verify({ secret, token: code })` — allows 1 step drift (30 seconds)
5. Issue access token + refresh token
6. Set refresh token in httpOnly cookie

### POST /api/v1/auth/admin/refresh

```
// No body — refresh token is in the httpOnly cookie

Response 200:
{
  "data": {
    "accessToken": "...",
    "user": { ... }
  }
}

Response 401 (expired/invalid cookie):
{ "error": { "code": "INVALID_REFRESH_TOKEN", ... } }
```

**Backend processing:**
1. Read refresh token from `req.cookies.refreshToken`
2. Verify JWT signature
3. Look up refresh token hash in DB (verify not revoked)
4. Check activity timeout (8 hours of inactivity → revoke)
5. Issue new access token + rotate refresh token

### POST /api/v1/auth/admin/logout

```
// No body needed

Response 200: { "data": { "message": "Logged out" } }
// + Set-Cookie: refreshToken=; Max-Age=0 (clear cookie)
```

**Backend processing:**
1. Read refresh token from cookie
2. Revoke it in DB
3. Clear the cookie

---

## MFA Enrollment

### POST /api/v1/auth/admin/mfa/enroll

```
// Requires valid admin access token

Response 200:
{
  "data": {
    "secret": "BASE32ENCODEDSTRING",
    "uri": "otpauth://totp/MegaPortfolio:admin@example.com?secret=...&issuer=MegaPortfolio",
    "qrCode": "data:image/png;base64,..."  // QR code for authenticator app
  }
}
```

### POST /api/v1/auth/admin/mfa/verify-enrollment

```
Request: { code: string }  // 6-digit code from authenticator app

Response 200:
{
  "data": {
    "backupCodes": ["XXXXX-XXXXX", ...]  // 8 backup codes, shown ONCE
  }
}
```

**Backend processing:**
1. Verify the code against the secret stored in the user's pending enrollment
2. Mark `mfaEnrolled: true`
3. Generate 8 backup codes, hash them, store hashes
4. Return plaintext backup codes (never stored)

---

## Password Reset (Admin)

### POST /api/v1/auth/admin/password-reset/request

```
Request: { email: string }
Response 200: { "data": { "message": "If this email exists, a reset link was sent." } }
// Always returns 200 to prevent email enumeration
```

**Backend:** Generates a time-limited reset token (expires 1 hour), stores hash in DB, sends email with link.

### POST /api/v1/auth/admin/password-reset/confirm

```
Request: { token: string, newPassword: string }
Response 200: { "data": { "message": "Password updated. Please log in again." } }
```

**Backend:** Verifies token, hashes new password with bcrypt (cost factor 12), invalidates all existing refresh tokens.

---

## requireAuth Middleware

```typescript
// middleware/require-auth.ts
import { verifyJWT } from '../infrastructure/jwt'

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing authorization header' } })
  }

  const token = authHeader.slice(7)
  try {
    const payload = verifyJWT(token)
    req.user = payload
    next()
  } catch {
    res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' } })
  }
}

export function requireRole(roles: string[]) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } })
    }
    next()
  }
}
```

---

## Related Documents

- [docs/02-ADMIN-PANEL/AUTHENTICATION.md](../02-ADMIN-PANEL/AUTHENTICATION.md) — Admin Panel auth flow
- [docs/01-FRONTEND/AUTHENTICATION_INTEGRATION.md](../01-FRONTEND/AUTHENTICATION_INTEGRATION.md) — Frontend auth
- [SECURITY_CONTROLS.md](SECURITY_CONTROLS.md) — Brute force protection
