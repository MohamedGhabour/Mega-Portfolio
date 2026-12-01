# Data Fetching

This document covers all data fetching patterns used in the frontend, organized by rendering strategy.

---

## Fetching in Server Components

Server Components fetch data directly using the `fetch` API with Next.js cache extensions. No third-party library is needed.

### Basic Pattern

```typescript
// features/projects/project-grid.tsx
export async function ProjectGrid({ locale }: { locale: string }) {
  const response = await fetch(
    `${process.env.API_URL}/v1/projects?status=published&locale=${locale}`,
    {
      next: {
        tags: ['projects'],      // cache tag for on-demand revalidation
        revalidate: 3600,        // time-based revalidation fallback (1 hour)
      },
    }
  )

  if (!response.ok) {
    throw new Error(`Failed to fetch projects: ${response.status}`)
  }

  const data = await response.json()
  return data.projects
}
```

The `throw` propagates to the nearest `error.tsx` boundary.

### Parallel Fetches

Fetch independent data sources in parallel with `Promise.all`:

```typescript
export async function HomePage({ locale }: { locale: string }) {
  const [projects, skills, experience] = await Promise.all([
    fetchFeaturedProjects(locale),
    fetchFeaturedSkills(locale),
    fetchLatestExperience(locale),
  ])

  return (
    <>
      <ProjectSection projects={projects} />
      <SkillsSection skills={skills} />
      <ExperienceSection experience={experience} />
    </>
  )
}
```

Do not `await` sequentially when the fetches are independent — this creates a waterfall.

### Caching Behavior

| `cache` option | Behavior |
|---------------|----------|
| `force-cache` (default) | Cached indefinitely (SSG) |
| `no-store` | Never cached (SSR) |
| `{ next: { revalidate: N } }` | ISR — re-fetch after N seconds |
| `{ next: { tags: ['tag'] } }` | Cache until `revalidateTag('tag')` called |

---

## On-Demand Revalidation

When the Admin Panel publishes content, the backend notifies the frontend to clear its cache.

**Revalidation API route:**

```typescript
// app/api/revalidate/route.ts
import { revalidateTag } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get('secret')

  if (secret !== process.env.REVALIDATION_SECRET) {
    return NextResponse.json({ error: 'Invalid secret' }, { status: 401 })
  }

  const { tag } = await request.json()
  revalidateTag(tag)

  return NextResponse.json({ revalidated: true, tag })
}
```

**Backend calls this after publishing content:**
```
POST https://mohamed-ghabour.info/api/revalidate?secret=SECRET
Body: { "tag": "projects" }
```

Available cache tags: `projects`, `blog`, `skills`, `experience`, `services`, `settings`.

---

## Fetching in Client Components (TanStack Query)

Client Components use TanStack Query for data that changes while the user is on the page.

### Setup

```typescript
// src/lib/query-client.ts
import { QueryClient } from '@tanstack/react-query'

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,  // 1 minute
        gcTime: 5 * 60 * 1000, // 5 minutes garbage collection
      },
    },
  })
}

// Singleton for client
let browserQueryClient: QueryClient | undefined

export function getQueryClient() {
  if (typeof window === 'undefined') {
    return makeQueryClient()
  }
  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient()
  }
  return browserQueryClient
}
```

### Query Pattern

```typescript
// features/booking/use-availability.ts
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'
import type { TimeSlot } from '@repo/types'

export function useAvailableSlots(date: string, serviceId: string) {
  return useQuery({
    queryKey: ['availability', date, serviceId],
    queryFn: () =>
      apiClient.get<TimeSlot[]>(`/bookings/slots?date=${date}&service=${serviceId}`),
    enabled: Boolean(date && serviceId),
    staleTime: 30 * 1000,  // slots go stale after 30 seconds
  })
}
```

### Mutation Pattern

```typescript
// features/contact/use-contact.ts
import { useMutation } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'
import type { ContactRequest } from '@repo/types'

export function useSubmitContact() {
  return useMutation({
    mutationFn: (data: ContactRequest) => apiClient.post('/contact', data),
    onError: (error) => {
      // Log to monitoring, show user-friendly error
      console.error('Contact submission failed:', error)
    },
  })
}
```

---

## API Client

The API client is a typed wrapper around `fetch`. See [API_INTEGRATION.md](API_INTEGRATION.md) for the full implementation.

```typescript
// lib/api/client.ts
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1'

class ApiClient {
  async get<T>(path: string): Promise<T> {
    const response = await fetch(`${BASE_URL}${path}`)
    if (!response.ok) throw new ApiError(response)
    const data = await response.json()
    return data.data as T  // unwrap the { data, meta } envelope
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!response.ok) throw new ApiError(response)
    const data = await response.json()
    return data.data as T
  }
}

export const apiClient = new ApiClient()
```

---

## Error Handling in Fetches

### Server Components

Throw errors — Next.js catches them in the nearest `error.tsx` boundary:

```typescript
// app/[locale]/projects/page.tsx
export default async function ProjectsPage({ params }: { params: { locale: string } }) {
  // If this throws, the error.tsx boundary renders
  const projects = await fetchProjects(params.locale)
  return <ProjectGrid projects={projects} />
}
```

```typescript
// app/[locale]/error.tsx
'use client'
export default function LocaleError({ error, reset }) {
  return (
    <div role="alert">
      <h2>Something went wrong</h2>
      <button onClick={reset}>Try again</button>
    </div>
  )
}
```

### Client Components (TanStack Query)

Handle via query state:

```typescript
function AvailabilityCalendar({ date, serviceId }) {
  const { data, isLoading, isError, error } = useAvailableSlots(date, serviceId)

  if (isLoading) return <CalendarSkeleton />
  if (isError) return <ErrorMessage message="Could not load availability. Please try again." />
  
  return <SlotGrid slots={data} />
}
```

---

## Loading States

Every async Server Component should be wrapped in `<Suspense>` with a skeleton fallback:

```tsx
// app/[locale]/page.tsx
<Suspense fallback={<ProjectGridSkeleton />}>
  <ProjectGrid locale={locale} />
</Suspense>
```

Skeleton components mirror the layout of their corresponding content components, using Tailwind's `animate-pulse` class.

---

## Related Documents

- [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) — Rendering strategies
- [API_INTEGRATION.md](API_INTEGRATION.md) — API client architecture
- [STATE_MANAGEMENT.md](STATE_MANAGEMENT.md) — When to use each tool
- [ERROR_HANDLING.md](ERROR_HANDLING.md) — Error boundary placement
