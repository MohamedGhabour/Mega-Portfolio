# Admin Authentication

Admin authentication uses email + password + TOTP MFA. Google OAuth is explicitly NOT used for admin access.

**Reason:** Admin access must not depend on the security of an external Google account. If Google's OAuth service is unavailable or the owner's Google account is compromised, admin access would be lost or exposed. Local credentials with TOTP give full control. See [ADR-005](../../decisions/ADR-005-admin-auth-no-google.md).

---

## Login Flow

```mermaid
sequenceDiagram
    participant Admin as Admin Browser
    participant AP as Admin Panel SPA
    participant BE as Backend API

    Admin->>AP: Enter email + password
    AP->>BE: POST /api/v1/auth/admin/login
    BE->>AP: { status: "mfa_required", tempToken }
    AP->>Admin: Show TOTP input screen
    Admin->>AP: Enter TOTP code
    AP->>BE: POST /api/v1/auth/admin/mfa { tempToken, code }
    BE->>AP: { accessToken, refreshToken, user }
    AP->>Admin: Store tokens, redirect to dashboard
```

### Step 1: Email + Password

```typescript
// POST /api/v1/auth/admin/login
// Request:
{ email: string, password: string }

// Response (MFA required):
{
  status: "mfa_required",
  tempToken: "...",  // Short-lived (5 minutes), single-use
}

// Response (incorrect credentials):
{ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } }
// HTTP 401
```

The `tempToken` is returned only after correct password. It authorizes the MFA step.

### Step 2: TOTP Verification

```typescript
// POST /api/v1/auth/admin/mfa
// Request:
{ tempToken: string, code: string }  // 6-digit TOTP code

// Response (success):
{
  data: {
    accessToken: "eyJhbGc...",   // 15 minutes
    refreshToken: "eyJhbGc...", // 7 days, stored in httpOnly cookie by backend
    user: { id: string, email: string, role: "super_admin" | "editor" }
  }
}

// Response (invalid code):
{ error: { code: "INVALID_MFA_CODE", message: "Invalid or expired code" } }
// HTTP 401
```

---

## JWT Storage

| Token | Storage | Reason |
|-------|---------|--------|
| Access token | `memory` (React state/context) | Never persists to storage — lost on tab close |
| Refresh token | `httpOnly cookie` (set by backend) | Cannot be read by JavaScript — XSS-resistant |

**Rule:** The access token is stored in memory only. It is NOT stored in `localStorage` or `sessionStorage`. Storing JWTs in `localStorage` exposes them to XSS attacks.

```typescript
// src/lib/auth/auth-context.tsx
'use client' — no, this is a React SPA, all components are client

import { createContext, useContext, useState, useCallback } from 'react'

interface AuthState {
  accessToken: string | null
  user: AdminUser | null
  isAuthenticated: boolean
  isLoading: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    accessToken: null,
    user: null,
    isAuthenticated: false,
    isLoading: true,
  })

  // On mount, try to refresh using the httpOnly cookie
  useEffect(() => {
    refreshAccessToken()
  }, [])

  const refreshAccessToken = useCallback(async () => {
    try {
      // The refresh token is in the httpOnly cookie — no JS access needed
      const response = await axios.post('/api/v1/auth/admin/refresh')
      setState({
        accessToken: response.data.data.accessToken,
        user: response.data.data.user,
        isAuthenticated: true,
        isLoading: false,
      })
    } catch {
      setState((s) => ({ ...s, isAuthenticated: false, isLoading: false }))
    }
  }, [])

  const login = useCallback((accessToken: string, user: AdminUser) => {
    setState({ accessToken, user, isAuthenticated: true, isLoading: false })
  }, [])

  const logout = useCallback(async () => {
    await axios.post('/api/v1/auth/admin/logout')  // Clears httpOnly cookie
    setState({ accessToken: null, user: null, isAuthenticated: false, isLoading: false })
  }, [])

  return (
    <AuthContext.Provider value={{ ...state, login, logout, refreshAccessToken }}>
      {children}
    </AuthContext.Provider>
  )
}
```

---

## Token Refresh

Access tokens expire in 15 minutes. Axios interceptors handle refresh transparently:

```typescript
// src/lib/api/axios-client.ts
import axios from 'axios'

// Axios instance for admin API calls
export const adminApiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,  // Include httpOnly refresh token cookie
})

// Request interceptor: attach access token
adminApiClient.interceptors.request.use((config) => {
  const accessToken = getAccessToken()  // from auth context
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

// Response interceptor: refresh on 401
let isRefreshing = false
let refreshQueue: Array<(token: string) => void> = []

adminApiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status !== 401 || error.config._retry) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        refreshQueue.push((token) => {
          error.config.headers.Authorization = `Bearer ${token}`
          resolve(adminApiClient(error.config))
        })
      })
    }

    isRefreshing = true
    error.config._retry = true

    try {
      const { data } = await axios.post('/api/v1/auth/admin/refresh', {}, { withCredentials: true })
      const newToken = data.data.accessToken

      setAccessToken(newToken)  // update auth context
      refreshQueue.forEach((cb) => cb(newToken))
      refreshQueue = []

      error.config.headers.Authorization = `Bearer ${newToken}`
      return adminApiClient(error.config)
    } catch {
      // Refresh failed — force logout
      logout()
      return Promise.reject(error)
    } finally {
      isRefreshing = false
    }
  }
)
```

---

## Route Protection

```typescript
// src/components/layout/protected-layout.tsx
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/lib/auth/auth-context'

export function ProtectedLayout() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) return <FullPageSpinner />
  if (!isAuthenticated) return <Navigate to="/login" replace />

  return (
    <div>
      <Sidebar />
      <main><Outlet /></main>
    </div>
  )
}
```

---

## Session Timeout

Admin sessions expire due to:
1. Access token expiry (15 min) → auto-refreshed via interceptor
2. Refresh token expiry (7 days) → forces re-login
3. 8 hours of inactivity → backend invalidates refresh token

The backend tracks the last activity timestamp and invalidates the refresh token if no activity in 8 hours.

---

## MFA Enrollment

New admin users must enroll TOTP before their first login. Enrollment:

1. Backend generates a TOTP secret
2. Backend returns a `otpauth://` URI
3. Admin scans QR code in authenticator app (Google Authenticator, Authy, etc.)
4. Admin verifies with one code to confirm enrollment
5. Backend marks MFA as enrolled and returns backup codes

Backup codes are shown once and must be stored securely by the admin.

---

## Password Reset

The admin can reset their password via a secure email link:

1. POST `/api/v1/auth/admin/password-reset/request` with email
2. Backend sends a time-limited (1 hour) reset link to the admin's email
3. Admin opens link: GET `/api/v1/auth/admin/password-reset?token=...`
4. Admin submits new password: POST `/api/v1/auth/admin/password-reset/confirm`
5. Backend invalidates all existing refresh tokens (force re-login)

**Note:** The password reset endpoint rate-limits reset requests to prevent email flooding.

---

## Security Controls

| Control | Implementation |
|---------|---------------|
| Brute force protection | 5 failed login attempts → 15-minute lockout |
| Rate limiting | Login endpoint: 10 requests/minute per IP |
| Credential logging | Passwords never logged |
| Session invalidation | Logout invalidates refresh token in backend |
| HTTPS only | Admin panel served over HTTPS only |
| Token in memory | Access token never touches localStorage |

---

## Related Documents

- [RBAC_AND_PERMISSIONS.md](RBAC_AND_PERMISSIONS.md) — Role-based access control
- [API_CLIENT.md](API_CLIENT.md) — Axios interceptor implementation
- [docs/03-BACKEND/AUTHENTICATION_MODULE.md](../03-BACKEND/AUTHENTICATION_MODULE.md) — Backend auth
