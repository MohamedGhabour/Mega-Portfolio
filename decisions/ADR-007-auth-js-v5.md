# ADR-007: Auth.js v5 for Visitor Authentication

**Status:** Accepted  
**Date:** 2026-12-01

---

## Context

The public portfolio website allows visitors to sign in with Google to access personalized features (saved bookings, etc.). The authentication flow needs to handle:
- Google OAuth consent and token exchange
- Session management (cookie-based)
- Secure token storage on the client
- Integration with Next.js App Router (Server Components, middleware, route handlers)

Options considered:
1. **Auth.js v5 (NextAuth.js v5)** — React/Next.js authentication library
2. **Lucia Auth** — lightweight auth library
3. **Custom OAuth implementation** — build the Google OAuth flow from scratch
4. **Clerk** — hosted auth service
5. **Firebase Auth** — Google's hosted auth service

---

## Decision

Use **Auth.js v5 (the beta release, also known as NextAuth v5)**.

---

## Rationale

**Against Lucia Auth:**
- Lucia handles sessions but not OAuth providers — still need to implement Google OAuth flow
- More manual configuration for the Next.js App Router adapter
- Smaller community and less documentation

**Against custom OAuth:**
- Google OAuth involves token exchange, ID token verification, and secure session storage — reinventing this introduces security risks
- Auth.js handles token rotation, PKCE, and state parameters correctly
- Not a valuable learning exercise for this project

**Against Clerk:**
- Hosted service with per-user pricing — becomes expensive if the portfolio gets traffic
- Less control over the user data and auth flow
- Vendor lock-in for auth is high-risk

**Against Firebase Auth:**
- Requires a Firebase project and SDK
- The backend would need to verify Firebase tokens (additional complexity)
- Vendor lock-in

**Auth.js v5 provides:**
- First-class Next.js App Router support (`auth()` in Server Components, `useSession()` in Client Components)
- Google provider built-in with correct OAuth implementation
- `auth()` in middleware for route protection
- Session stored in a secure httpOnly cookie by default
- The backend can verify the session by accepting the Google ID token and issuing its own JWT

**Note on v5 beta:**

Auth.js v5 is in beta but is the documented path for Next.js App Router. The API surface is stable for the patterns used here, and v4 (the stable release) has poor App Router support.

---

## Consequences

- Must install `next-auth@beta` (the v5 package name in the interim period)
- Auth.js v5 uses `@auth/core` under the hood — the import path is `next-auth`
- The session callback must augment the JWT with the backend-issued access token
- TypeScript augmentation is required (`next-auth.d.ts`) to extend the Session and JWT types
- If Auth.js v5 becomes v5-stable, no migration needed
