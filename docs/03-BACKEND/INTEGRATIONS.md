# External Integrations

---

## Google OAuth / OIDC

Used for visitor sign-in. The backend verifies Google ID tokens issued by Auth.js on the frontend.

**Package:** `google-auth-library`

```typescript
import { OAuth2Client } from 'google-auth-library'

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)

export async function verifyGoogleIdToken(idToken: string) {
  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  })
  const payload = ticket.getPayload()
  if (!payload) throw new UnauthorizedError('Invalid Google token')

  return {
    googleId: payload.sub,
    email: payload.email!,
    name: payload.name ?? '',
    picture: payload.picture ?? null,
    emailVerified: payload.email_verified ?? false,
  }
}
```

**Environment variables:** `GOOGLE_CLIENT_ID`

---

## Resend (Email)

Used for transactional email: booking confirmations, contact form notifications, admin password resets.

**Package:** `resend`

```typescript
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendEmail(options: {
  to: string
  subject: string
  html: string
  replyTo?: string
}): Promise<void> {
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,  // e.g. "Mohamed Ghabour <noreply@mohamed-ghabour.info>"
    to: options.to,
    subject: options.subject,
    html: options.html,
    replyTo: options.replyTo,
  })

  if (error) {
    // Log error but don't throw — email failures should not break the main operation
    logger.error({ error, to: options.to, subject: options.subject }, 'Email send failed')
  }
}
```

**Email templates:**

| Trigger | Recipient | Template |
|---------|----------|---------|
| Booking submitted | Admin | New booking notification |
| Booking confirmed | Visitor | Booking confirmation with details |
| Booking cancelled | Visitor | Cancellation notice + reason |
| Contact form submitted | Admin | New inquiry notification |
| Contact form submitted | Visitor | Auto-reply acknowledgement |
| Password reset requested | Admin | Reset link (expires 1 hour) |

**Environment variables:** `RESEND_API_KEY`, `EMAIL_FROM`

---

## GitHub API

Used to display repository statistics on the portfolio (stars, repos, contributions). Public API only — no user data is accessed.

**Endpoint:** `https://api.github.com/users/{username}`

```typescript
const GITHUB_API_BASE = 'https://api.github.com'

export async function getGitHubStats(username: string) {
  const headers: Record<string, string> = {
    'User-Agent': 'mega-portfolio-backend/1.0',
    Accept: 'application/vnd.github.v3+json',
  }

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  }

  const [userRes, reposRes] = await Promise.all([
    fetch(`${GITHUB_API_BASE}/users/${username}`, { headers }),
    fetch(`${GITHUB_API_BASE}/users/${username}/repos?per_page=100&type=owner`, { headers }),
  ])

  if (!userRes.ok) throw new Error(`GitHub API error: ${userRes.status}`)

  const user = await userRes.json()
  const repos = reposRes.ok ? await reposRes.json() : []

  return {
    username: user.login,
    publicRepos: user.public_repos,
    followers: user.followers,
    totalStars: repos.reduce((sum: number, r: any) => sum + r.stargazers_count, 0),
  }
}
```

**Rate limits:**
- Unauthenticated: 60 requests/hour (per IP)
- Authenticated: 5,000 requests/hour

A `GITHUB_TOKEN` read-only personal access token is recommended to avoid rate limiting. Cache results for 1 hour in the backend response (or via frontend ISR).

**Environment variables:** `GITHUB_TOKEN` (optional), `GITHUB_USERNAME`

---

## Google Calendar (Optional — Phase 4+)

If the owner decides to sync bookings with Google Calendar, the backend would use the Google Calendar API with a service account.

**Decision required:** Whether to implement Google Calendar sync is an owner decision. It is not documented as implemented here — only the integration pattern is noted.

If implemented:
- Use a **service account** with domain-wide delegation or direct calendar sharing
- Create calendar events on booking confirmation
- Delete/update events on cancellation or rescheduling
- Package: `googleapis`

---

## Retry Strategy

For external API calls that can be safely retried (idempotent reads):

```typescript
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: { retries?: number; delayMs?: number } = {},
): Promise<T> {
  const { retries = 3, delayMs = 500 } = options
  let lastError: Error

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastError = err as Error
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, delayMs * 2 ** attempt))  // exponential backoff
      }
    }
  }

  throw lastError!
}
```

**When to retry:**
- GitHub API reads: yes (network errors, 503)
- Email sends: no (risk of duplicate delivery)
- Google token verification: no (failure is fast and retrying doesn't help)
- R2 uploads: no (presigned URL handles its own lifecycle)

---

## Related Documents

- [AUTHENTICATION_MODULE.md](AUTHENTICATION_MODULE.md) — Google ID token verification in auth flow
- [MEDIA_AND_STORAGE.md](MEDIA_AND_STORAGE.md) — R2 / Cloudflare integration
- [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) — All integration credentials
