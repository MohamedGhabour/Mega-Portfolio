# Security Architecture

---

## Security Boundaries

```
┌──────────────────────────────────────────────────────────────────────────┐
│  PUBLIC ZONE                                                              │
│  Anyone on the internet                                                   │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │  Cloudflare Edge                                                    │  │
│  │  - DDoS protection                                                  │  │
│  │  - WAF (Web Application Firewall)                                   │  │
│  │  - Rate limiting at CDN layer (optional)                            │  │
│  │  - TLS termination (public → Cloudflare)                           │  │
│  └────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
                              │ HTTPS (Cloudflare Origin cert)
┌──────────────────────────────────────────────────────────────────────────┐
│  VPS PERIMETER (Hostinger VPS)                                            │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │  Nginx                                                              │  │
│  │  - Only ports 80, 443 open to Cloudflare IPs                       │  │
│  │  - Internal backend/DB ports NOT exposed                           │  │
│  │  - Helmet security headers on API responses                        │  │
│  └────────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌──────────────────┐ │
│  │  Next.js (:3000)    │  │  Backend API (:4000) │  │  MongoDB (:27017)│ │
│  │                     │  │                     │  │                  │ │
│  │  TRUST: none for    │  │  TRUST: Verifies    │  │  NOT exposed     │ │
│  │  user input         │  │  all JWTs, all Zod  │  │  externally      │ │
│  │                     │  │  schemas            │  │                  │ │
│  └─────────────────────┘  └─────────────────────┘  └──────────────────┘ │
│                                                                          │
│  Internal Docker network — containers communicate only via service names  │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Trust Levels

| Origin | Trust level | Verification |
|--------|-------------|-------------|
| Anonymous request | Untrusted | Zod validation on all inputs |
| Visitor with JWT | Low trust | JWT signature + expiry, server-side |
| Admin with JWT | Medium trust | JWT signature + expiry + role claim, server-side |
| Super Admin JWT | High trust | JWT + role = `super_admin` |
| Internal service-to-service | Full trust | Same Docker network (no auth needed between containers) |

---

## Authentication Flows

### Visitor (Google OAuth)

```
Browser ──────────────────── Google OAuth ──────────────────── Backend
   │                               │                              │
   │  Auth.js manages OAuth flow   │                              │
   │◄─────────────────────────────►│                              │
   │                               │                              │
   │  Auth.js → POST /auth/google  │                              │
   │  { idToken: "..." }           │                              │
   │──────────────────────────────────────────────────────────► │
   │                               │  google-auth-library verifies│
   │                               │  idToken against Google certs│
   │                               │◄─────────────────────────────│
   │◄──────────────────────────────│  JWT (access + refresh)      │
```

### Admin (Email + TOTP MFA)

```
Admin Browser ──────────────────── Backend ──────── MongoDB
      │                                │                │
      │  POST /auth/admin/login        │                │
      │  { email, password }           │                │
      │───────────────────────────────►│                │
      │                                │  bcrypt.compare│
      │                                │───────────────►│
      │◄───────────────────────────────│  tempToken (5m)│
      │                                │                │
      │  POST /auth/admin/mfa          │                │
      │  { tempToken, code }           │                │
      │───────────────────────────────►│                │
      │                                │  TOTP.verify   │
      │◄─────────────────────────────── access token (memory)
      │                                 refresh token (httpOnly cookie)
```

---

## Token Storage Rules

| Token | Storage | Rationale |
|-------|---------|-----------|
| Admin access token | JavaScript memory (in-process variable) | Not accessible via XSS |
| Admin refresh token | httpOnly cookie (SameSite=Strict) | Not accessible via JS, CSRF-protected |
| Auth.js session | httpOnly cookie | Managed by Auth.js |
| Visitor JWT | Auth.js JWT (httpOnly cookie) | Managed by Auth.js |

**Rule:** Never store tokens in localStorage or sessionStorage.

---

## Authorization Model

Authorization is **server-side only**. The frontend may show or hide UI elements based on the user's role, but every protected action is enforced at the API layer.

```
Request → requireAuth (verify JWT) → requireRole(['super_admin']) → handler
```

Skipping the UI check does not bypass the API check. See [docs/02-ADMIN-PANEL/RBAC_AND_PERMISSIONS.md](../docs/02-ADMIN-PANEL/RBAC_AND_PERMISSIONS.md).

---

## Attack Surface and Mitigations

| Attack | Mitigation |
|--------|-----------|
| XSS | CSP headers, DOMPurify for user content, React's auto-escaping |
| CSRF | SameSite=Strict cookie, Bearer token in Authorization header |
| SQL injection | N/A (MongoDB); Zod validation prevents operator injection |
| Brute force | Rate limiting (5 login attempts per 15 min), account lockout |
| Credential stuffing | TOTP MFA on admin accounts |
| Token theft | Short-lived access tokens (15 min); in-memory storage |
| Path traversal | No user-controlled file paths; R2 storage paths are UUIDs |
| Mass assignment | Zod schemas explicitly enumerate allowed fields |
| Sensitive data exposure | No secrets in logs; `NEXT_PUBLIC_` rule; .gitignore for .env |

---

## Related Documents

- [docs/SECURITY/SECURITY_REVIEW.md](../docs/SECURITY/SECURITY_REVIEW.md) — Full OWASP-based review
- [docs/03-BACKEND/SECURITY_CONTROLS.md](../docs/03-BACKEND/SECURITY_CONTROLS.md) — Backend controls
- [docs/02-ADMIN-PANEL/AUTHENTICATION.md](../docs/02-ADMIN-PANEL/AUTHENTICATION.md) — Admin auth detail
