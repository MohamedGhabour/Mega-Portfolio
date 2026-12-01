# Google Sign-In

This document details the Google OAuth configuration, callback handling, and visitor account creation flow.

---

## Purpose

Google Sign-In is offered as an optional convenience for visitors who want to:
- Track their booking history
- Access a personalized account page

It is not required. All public portfolio content is accessible without authentication.

---

## Google Cloud Project Setup

**Prerequisites (owner must complete before Phase 4):**

1. Create a project in [Google Cloud Console](https://console.cloud.google.com)
2. Enable the **Google+ API** (or People API)
3. Create OAuth 2.0 credentials:
   - Application type: **Web application**
   - Authorized JavaScript origins: `https://mohamed-ghabour.info`, `http://localhost:3000`
   - Authorized redirect URIs: `https://mohamed-ghabour.info/api/auth/callback/google`, `http://localhost:3000/api/auth/callback/google`
4. Copy Client ID and Client Secret to environment variables

```bash
AUTH_GOOGLE_ID=<your-client-id>.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=<your-client-secret>
```

---

## OAuth Scope

The minimum required scope is used:

| Scope | Purpose |
|-------|---------|
| `openid` | Required for OIDC — returns a verifiable ID token |
| `email` | Visitor's email address (for contact and booking notifications) |
| `profile` | Display name and profile picture |

**Not requested:**
- Drive, Calendar, Contacts, or any other Google service scope
- Requesting extra scopes requires a Google verification review and is unnecessary

---

## Callback Flow

```mermaid
sequenceDiagram
    participant Browser
    participant NextJS as Next.js (Auth.js)
    participant Google as Google OAuth
    participant Backend

    Browser->>NextJS: GET /api/auth/signin/google
    NextJS->>Google: Redirect with client_id, scope, state, nonce
    Google->>Browser: Google consent screen
    Browser->>Google: User approves
    Google->>NextJS: GET /api/auth/callback/google?code=...&state=...
    NextJS->>Google: POST token exchange (code → id_token + access_token)
    NextJS->>Backend: POST /api/v1/auth/google { idToken }
    Backend->>NextJS: { accessToken, refreshToken, user }
    NextJS->>Browser: Set session cookie, redirect to callbackUrl
```

The `state` parameter prevents CSRF on the OAuth flow. Auth.js handles state generation and verification automatically.

---

## Backend Token Exchange

After Google validates the user, Auth.js sends the Google ID token to the backend. The backend:
1. Verifies the ID token signature against Google's public keys
2. Extracts email, name, picture, and Google user ID
3. Creates a user record if the email is new, or updates the existing record
4. Issues a backend access token and refresh token

```
POST /api/v1/auth/google
Content-Type: application/json

{
  "idToken": "eyJhbGc..."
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

---

## User Creation on First Sign-In

On first sign-in, the backend creates a `User` document:

```
{
  googleId: "...",
  email: "user@example.com",
  name: "John Doe",
  picture: "https://lh3.googleusercontent.com/...",
  role: "visitor",
  createdAt: "2026-12-01T...",
  lastLoginAt: "2026-12-01T..."
}
```

On subsequent sign-ins, `lastLoginAt` is updated. The user's email is used for booking confirmation emails — the visitor does not need to re-enter it.

---

## Security Considerations

| Risk | Mitigation |
|------|-----------|
| ID token forgery | Backend verifies signature using Google's JWKS endpoint |
| State parameter tampering | Auth.js validates state automatically |
| Nonce replay | Auth.js includes and validates nonce in ID token |
| Excessive scope | Only `openid email profile` requested |
| Token leakage | Tokens stored in httpOnly cookies, not localStorage |
| Subdomain cookie leakage | Cookie `domain` is not set to `.mohamed-ghabour.info` — only the root domain receives it |

---

## Sign-In Button Component

```tsx
// components/layout/sign-in-button.tsx
'use client'

import { signIn } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import GoogleIcon from '@/components/icons/google'

export function SignInButton() {
  return (
    <Button
      variant="secondary"
      onClick={() => signIn('google', { callbackUrl: '/en/account' })}
      type="button"
    >
      <GoogleIcon aria-hidden />
      Sign in with Google
    </Button>
  )
}
```

---

## Related Documents

- [AUTHENTICATION_INTEGRATION.md](AUTHENTICATION_INTEGRATION.md) — Auth.js v5 session management
- [docs/03-BACKEND/AUTHENTICATION_MODULE.md](../03-BACKEND/AUTHENTICATION_MODULE.md) — Backend token verification
