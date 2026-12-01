# Error Handling

This document defines error boundary placement, API error classification, user-facing messages, and error monitoring.

---

## Error Boundary Hierarchy

Next.js App Router uses file-based error boundaries. Place them at the appropriate granularity:

```
app/
├── global-error.tsx          # Catches errors in root layout (rare)
├── [locale]/
│   ├── error.tsx             # Catches errors in locale layout and all pages
│   ├── not-found.tsx         # 404 for the locale subtree
│   ├── projects/
│   │   ├── error.tsx         # Optional: project-specific error UI
│   │   └── [slug]/
│   │       └── not-found.tsx # 404 for unknown project slugs
│   └── blog/
│       └── [slug]/
│           └── not-found.tsx # 404 for unknown blog slugs
```

### global-error.tsx

```typescript
// app/global-error.tsx
'use client'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html>
      <body>
        <main style={{ padding: '2rem', textAlign: 'center' }}>
          <h1>Something went wrong</h1>
          <p>An unexpected error occurred. Please try refreshing the page.</p>
          <button onClick={reset}>Refresh</button>
        </main>
      </body>
    </html>
  )
}
```

### Locale-Level error.tsx

```typescript
// app/[locale]/error.tsx
'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function PageError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Log to monitoring (Sentry, Glitchtip, etc.)
    console.error('Page error:', error)
  }, [error])

  return (
    <main className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-text-secondary">
        We encountered an unexpected error. Please try again.
      </p>
      <Button onClick={reset}>Try again</Button>
    </main>
  )
}
```

### not-found.tsx

```typescript
// app/[locale]/not-found.tsx
import { Link } from '@/lib/i18n/navigation'

export default function NotFound() {
  return (
    <main className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-text-secondary">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <Link href="/">Go home</Link>
    </main>
  )
}
```

---

## Triggering not-found

Call `notFound()` from Next.js when a resource doesn't exist:

```typescript
// app/[locale]/projects/[slug]/page.tsx
import { notFound } from 'next/navigation'
import { fetchProjectBySlug } from '@/lib/api/projects'
import { ApiError } from '@/lib/api/client'

export default async function ProjectDetailPage({ params }) {
  try {
    const project = await fetchProjectBySlug(params.slug, params.locale)
    return <ProjectDetail project={project} />
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound()  // Renders not-found.tsx
    }
    throw error  // Re-throw for error.tsx
  }
}
```

---

## API Error Classification

| HTTP Status | Meaning | Frontend Handling |
|-------------|---------|------------------|
| 400 | Validation error | Show field-level errors from `error.details` |
| 401 | Unauthenticated | Redirect to sign-in (middleware) |
| 403 | Forbidden | Show permission error message |
| 404 | Not found | Call `notFound()` |
| 409 | Conflict (e.g., slot taken) | Show conflict message in UI |
| 422 | Unprocessable entity | Show validation summary |
| 429 | Rate limited | Show "Too many requests" with retry-after |
| 500 | Server error | Re-throw to error boundary |
| 503 | Service unavailable | Show maintenance message |

The `ApiError` class (see [API_INTEGRATION.md](API_INTEGRATION.md)) carries `status` and `code` for classification.

---

## User-Facing Error Messages

Error messages must:
1. Tell the user what went wrong (without exposing technical details)
2. Tell them what they can do about it
3. Be translated (all messages live in `messages/en.json` and `messages/ar.json`)

```json
// messages/en.json
{
  "Errors": {
    "generic": "Something went wrong. Please try again.",
    "notFound": "This page doesn't exist.",
    "forbidden": "You don't have permission to access this.",
    "rateLimit": "Too many requests. Please wait a moment and try again.",
    "networkError": "Network error. Check your connection and try again.",
    "formValidation": "Please check the highlighted fields and try again.",
    "bookingConflict": "This time slot is no longer available. Please choose another.",
    "contactSubmitFailed": "Failed to send message. Please try again or email directly."
  }
}
```

**Never expose:**
- Stack traces
- Database error messages
- Internal server paths
- API error codes (use the `code` only for classification, not display)

---

## Client Component Error Handling (TanStack Query)

```typescript
// features/booking/availability-calendar.tsx
'use client'

export function AvailabilityCalendar({ date, serviceId }) {
  const { data, isLoading, isError, error } = useAvailableSlots(date, serviceId)
  const t = useTranslations('Errors')

  if (isLoading) return <CalendarSkeleton />

  if (isError) {
    const message =
      error instanceof ApiError && error.status === 429
        ? t('rateLimit')
        : t('generic')

    return (
      <div role="alert" className="text-destructive">
        {message}
      </div>
    )
  }

  return <SlotGrid slots={data} />
}
```

---

## Error Logging to Monitoring

In Phase 11, Sentry or Glitchtip will capture frontend errors. The `error.tsx` `useEffect` and global error handler send errors to the monitoring service.

**Integration point (Phase 11):**

```typescript
// src/lib/monitoring.ts
export function captureError(error: Error, context?: Record<string, unknown>) {
  if (process.env.NODE_ENV === 'production') {
    // Sentry.captureException(error, { extra: context })
  } else {
    console.error('[Error]', error, context)
  }
}
```

The `error.digest` property is a Next.js-generated hash of the server error, useful for correlating with server logs.

---

## Related Documents

- [DATA_FETCHING.md](DATA_FETCHING.md) — Error handling in fetches
- [API_INTEGRATION.md](API_INTEGRATION.md) — ApiError class
- [TESTING_STRATEGY.md](TESTING_STRATEGY.md) — Testing error states
