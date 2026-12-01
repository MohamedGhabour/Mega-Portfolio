# Authentication Integration

This document covers Auth.js v5 integration for visitor authentication in the Next.js frontend.

---

## Overview

Visitors may optionally sign in with Google to:
- View their booking history
- Access a personalized account page

The portfolio is fully accessible without authentication. Sign-in is never required to browse content.

```mermaid
sequenceDiagram
    participant V as Visitor
    participant FE as Next.js Frontend
    participant AJ as Auth.js
    participant G as Google OAuth
    participant BE as Backend API

    V->>FE: Click "Sign in with Google"
    FE->>AJ: signIn('google')
    AJ->>G: Redirect to Google consent screen
    G->>AJ: Authorization code callback
    AJ->>G: Exchange code for tokens
    G->>AJ: Access token + ID token
    AJ->>BE: POST /api/v1/auth/google (ID token)
    BE->>AJ: { accessToken, user }
    AJ->>FE: Session created (httpOnly cookie)
    FE->>V: Redirect to /account
```

---

## Auth.js v5 Configuration

```typescript
// src/lib/auth/config.ts
import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import type { Session, JWT } from 'next-auth'

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
      authorization: {
        params: {
          scope: 'openid email profile',  // minimal scope — no Drive, no Calendar
        },
      },
    }),
  ],

  session: { strategy: 'jwt' },

  callbacks: {
    async jwt({ token, account, profile }) {
      if (account?.id_token) {
        // Exchange Google ID token for backend access token on first sign-in
        const response = await fetch(`${process.env.API_URL}/v1/auth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: account.id_token }),
        })
        const { data } = await response.json()
        token.accessToken = data.accessToken
        token.backendUserId = data.user.id
      }
      return token
    },

    async session({ session, token }) {
      session.accessToken = token.accessToken as string
      session.user.backendId = token.backendUserId as string
      return session
    },
  },

  pages: {
    signIn: undefined,    // Use Next.js default or redirect to Google directly
    error: '/auth/error', // Custom error page
  },
})
```

**Route handler:**
```typescript
// app/api/auth/[...nextauth]/route.ts
import { handlers } from '@/lib/auth/config'
export const { GET, POST } = handlers
```

---

## Middleware for Route Protection

```typescript
// middleware.ts
import { auth } from '@/lib/auth/config'
import createIntlMiddleware from 'next-intl/middleware'
import { locales, defaultLocale } from '@/config/locales'

const intlMiddleware = createIntlMiddleware({ locales, defaultLocale, localePrefix: 'always' })

const protectedRoutes = ['/account']

export default auth((req) => {
  const pathname = req.nextUrl.pathname
  const localeStripped = pathname.replace(/^\/(en|ar)/, '') || '/'

  // Check auth for protected routes
  if (protectedRoutes.some((route) => localeStripped.startsWith(route))) {
    if (!req.auth) {
      const locale = pathname.split('/')[1] ?? 'en'
      const url = new URL(`/${locale}`, req.url)
      return Response.redirect(url)
    }
  }

  return intlMiddleware(req)
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/auth).*)'],
}
```

---

## Session Access in Server Components

```typescript
// app/[locale]/account/page.tsx
import { auth } from '@/lib/auth/config'
import { redirect } from 'next/navigation'

export default async function AccountPage() {
  const session = await auth()

  // Middleware should catch this, but guard defensively
  if (!session) {
    redirect('/en')
  }

  return (
    <main>
      <h1>Welcome, {session.user.name}</h1>
      <AccountBookings userId={session.user.backendId} />
    </main>
  )
}
```

---

## Session Access in Client Components

```typescript
// components/layout/user-menu.tsx
'use client'

import { useSession, signIn, signOut } from 'next-auth/react'

export function UserMenu() {
  const { data: session, status } = useSession()

  if (status === 'loading') {
    return <div className="w-8 h-8 rounded-full bg-surface animate-pulse" aria-label="Loading" />
  }

  if (!session) {
    return (
      <button onClick={() => signIn('google')} type="button">
        Sign in
      </button>
    )
  }

  return (
    <div>
      <span>{session.user.name}</span>
      <button onClick={() => signOut()} type="button">Sign out</button>
    </div>
  )
}
```

The `SessionProvider` must wrap client components that use `useSession`:

```typescript
// app/[locale]/layout.tsx
import { SessionProvider } from 'next-auth/react'
import { auth } from '@/lib/auth/config'

export default async function LocaleLayout({ children }) {
  const session = await auth()

  return (
    <SessionProvider session={session}>
      {children}
    </SessionProvider>
  )
}
```

---

## Sign-In and Sign-Out Flows

**Sign-in:** Calls `signIn('google')` → redirects to Google → Google redirects back → Auth.js JWT callback runs → Backend creates/updates user → Session cookie set.

**Sign-out:** Calls `signOut()` → Auth.js clears session cookie → Backend access token is not explicitly revoked (tokens are short-lived at 15 minutes).

---

## JWT Handling Between Auth.js and Backend

Auth.js issues its own session JWT stored in a httpOnly cookie. The Backend also issues JWTs for API access. These are separate tokens:

| Token | Issued By | Stored In | Purpose |
|-------|-----------|-----------|---------|
| Auth.js session JWT | Auth.js | httpOnly cookie | Frontend session |
| Backend access token | Backend | Auth.js JWT `token.accessToken` | Backend API calls |

The backend access token is embedded in the Auth.js JWT via the `jwt` callback. When a Client Component calls the backend on behalf of a visitor, it extracts this token from the session.

Backend access tokens expire in 15 minutes. Auth.js JWTs last for the session. When the backend token expires, the visitor's next authenticated API call returns 401. At that point, the client should re-authenticate or the backend should provide a refresh mechanism for visitor tokens.

**For Phase 4, implement backend token refresh:** Store a refresh token in the Auth.js JWT, and refresh the access token silently when it expires.

---

## TypeScript Session Augmentation

Auth.js's default session type does not include `accessToken` or `backendId`. Augment the types:

```typescript
// src/types/next-auth.d.ts
import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    accessToken: string
    user: {
      backendId: string
    } & DefaultSession['user']
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string
    backendUserId?: string
  }
}
```

---

## Related Documents

- [GOOGLE_SIGN_IN.md](GOOGLE_SIGN_IN.md) — Google OAuth configuration details
- [ROUTING_AND_NAVIGATION.md](ROUTING_AND_NAVIGATION.md) — Route protection middleware
- [docs/03-BACKEND/AUTHENTICATION_MODULE.md](../03-BACKEND/AUTHENTICATION_MODULE.md) — Backend auth
