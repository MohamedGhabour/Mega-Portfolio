# Security Review

OWASP-based security review of the Mega Portfolio system.

**Scope:** All three application tiers (portfolio website, admin panel, backend API).  
**Standard:** OWASP Top 10 (2021 edition), supplemented by OWASP API Security Top 10.

---

## OWASP Top 10 Assessment

### A01: Broken Access Control

**Risk:** Visitors accessing admin routes; editors performing super_admin actions; admin panel bypassing backend authorization.

**Controls implemented:**

| Control | Location | Status |
|---------|---------|--------|
| JWT role verification on every protected endpoint | Backend middleware | Required |
| `requireRole(['super_admin'])` for destructive operations | Backend routes | Required |
| Admin Panel never connects to DB directly | Architecture | Required |
| Frontend route guards (UX only — not security) | Admin Panel | UX only |

**Critical principle:** The admin panel hides buttons based on role, but every API call is independently authorized by the backend. Bypassing the UI (e.g., via curl) does not bypass authorization.

**IDOR risk:** All MongoDB ObjectIds are exposed in API responses. Endpoints must verify the requesting user has access to the specific resource, not just the resource type.

---

### A02: Cryptographic Failures

**Risk:** Sensitive data in transit or at rest without encryption.

| Data | Protection |
|------|-----------|
| All traffic | HTTPS (TLS 1.2+), enforced by Cloudflare + HSTS |
| Admin passwords | bcrypt, cost factor 12 |
| TOTP secrets | AES-256-GCM encrypted at rest |
| Backup codes | bcrypt-hashed, shown once |
| Refresh tokens | SHA-256 hash stored; plaintext in httpOnly cookie |
| Environment variables | Never committed to git; on VPS via `.env` files |
| MongoDB connection | TLS enabled on Atlas; password-authenticated |

**Gaps/decisions needed:**
- MongoDB at-rest encryption: enabled on Atlas M10+; self-hosted requires filesystem encryption (owner decision)

---

### A03: Injection

**Risk:** NoSQL injection, XSS, command injection.

**NoSQL injection:**
- `mongoose.set('sanitizeFilter', true)` strips `$` operators from query inputs
- All inputs validated with Zod before reaching any query
- Never pass raw `req.body` to Mongoose queries

**XSS:**
- React auto-escapes all JSX rendering
- Rich text from TipTap is sanitized with `isomorphic-dompurify` before storage
- `DOMPurify.sanitize()` applied to any user-controlled HTML rendered on the portfolio
- CSP headers prevent inline script execution

**Command injection:**
- No shell commands in the codebase (no `exec`, `spawn` with user input)

---

### A04: Insecure Design

**Risk:** Architectural decisions that create security weaknesses.

**Design decisions assessed:**

| Decision | Assessment |
|----------|-----------|
| Admin Panel never connects to DB | Correct — eliminates entire class of database bypass attacks |
| Presigned URL for uploads | Correct — backend validates before issuing; never handles file bytes |
| In-memory access token storage | Correct — mitigates XSS token theft |
| httpOnly cookie for refresh token | Correct — not accessible via JavaScript |
| TOTP MFA required for admin | Correct — prevents credential stuffing |
| Short-lived access tokens (15 min) | Correct — limits blast radius of token compromise |

---

### A05: Security Misconfiguration

**Risk:** Default credentials, unnecessary features enabled, overly permissive settings.

**Checks:**

| Item | Status |
|------|--------|
| MongoDB default port exposed externally | No — only accessible within Docker network |
| OpenAPI docs in production | Disabled |
| Detailed error messages in production | No — `NODE_ENV=production` returns generic error messages |
| `.env` files committed | Never — `.gitignore` enforced |
| Helmet headers | Configured — HSTS, referrer policy, frame options |
| CORS | Allowlist of known origins only |
| MongoDB authentication | Required — no anonymous access |

---

### A06: Vulnerable and Outdated Components

**Risk:** Dependencies with known CVEs.

**Controls:**
- `pnpm audit` run in CI on every push
- Dependabot (or pnpm equivalent) for automated security updates
- Regular review of `npm audit` output before deploying

**Decision:** The owner must configure automated dependency alerts on the GitHub repository.

---

### A07: Identification and Authentication Failures

**Risk:** Weak passwords, no MFA, insecure session management.

| Threat | Mitigation |
|--------|-----------|
| Admin brute force | 5 failed attempts → 15-minute lockout |
| Weak admin password | Minimum length enforced at creation; complexity recommended |
| No MFA | TOTP MFA mandatory for all admin accounts |
| Session fixation | New tokens issued on login (refresh token rotation) |
| Token reuse after logout | Refresh tokens stored hashed in DB; logout revokes the hash |
| Visitor session hijacking | Auth.js manages sessions; httpOnly cookies |
| Password reset enumeration | Consistent "if this email exists, we sent a link" response |

---

### A08: Software and Data Integrity Failures

**Risk:** Tampered software supply chain, insecure deserialization.

| Control | Status |
|---------|--------|
| Package integrity | pnpm lockfile committed; integrity hashes verified |
| File upload validation | MIME type verified via magic bytes after upload to R2 |
| JSON parsing | Express `json()` middleware handles deserialization safely |
| JWT verification | `jsonwebtoken.verify()` with algorithm set explicitly (`HS256`) |

---

### A09: Security Logging and Monitoring Failures

**Risk:** Attacks go undetected; forensic investigation impossible.

| Logged event | Location |
|-------------|---------|
| All admin logins (success and failure) | Audit log |
| All admin content mutations | Audit log |
| Failed authentication attempts | pino logs |
| Rate limit exceeded | pino logs |
| 5xx errors | pino logs (with stack trace) |
| IP address | Audit log entries |

**Gaps:** No real-time alerting on suspicious patterns in Phase 3 (e.g., multiple failed logins across IPs). This is acceptable for a personal portfolio at this scale.

---

### A10: Server-Side Request Forgery (SSRF)

**Risk:** Backend making requests to internal services based on user-supplied URLs.

**Assessment:**
- The backend does not make requests to user-supplied URLs
- GitHub API is called with a hardcoded `GITHUB_USERNAME` environment variable
- Google token verification uses Google's JWKS endpoint (hardcoded in `google-auth-library`)
- R2 presigned URL generation uses a hardcoded endpoint from environment variables
- **Low risk** — no user-controlled URL inputs reach `fetch()` or HTTP client calls

---

## OWASP API Security Top 10 Additional Checks

### API1: Broken Object Level Authorization

Every endpoint that accepts a resource ID must verify the caller has access to that specific resource. Admin endpoints must verify `role`, not just `isAuthenticated`.

### API2: Broken Authentication

- JWT algorithm pinned to `HS256` in `verifyJWT`
- Tokens never logged
- Refresh tokens stored as hashes (not plaintext)

### API3: Broken Object Property Level Authorization

Zod schemas explicitly enumerate allowed fields on write. No mass assignment.

### API4: Unrestricted Resource Consumption

Rate limiting on all endpoints. File upload size limited (10 MB). Pagination on all list endpoints.

### API5: Broken Function Level Authorization

`requireRole(['super_admin'])` on destructive operations. Editors cannot delete content.

---

## Decisions Required from Owner

1. **MongoDB at-rest encryption**: Atlas M10+ for automatic encryption, or configure dm-crypt on VPS
2. **Automated dependency alerts**: Enable Dependabot or GitHub security advisories on the repo
3. **Log retention**: How long to keep backend logs (pino output) on the VPS (suggested: 90 days)
4. **Incident response**: What is the process if the admin panel is compromised? (suggested: rotate all secrets, force MFA re-enrollment)

---

## Related Documents

- [architecture/SECURITY_ARCHITECTURE.md](../../architecture/SECURITY_ARCHITECTURE.md) — Security boundaries and trust model
- [docs/03-BACKEND/SECURITY_CONTROLS.md](../03-BACKEND/SECURITY_CONTROLS.md) — Technical controls
- [docs/02-ADMIN-PANEL/RBAC_AND_PERMISSIONS.md](../02-ADMIN-PANEL/RBAC_AND_PERMISSIONS.md) — Authorization model
