# State Management

This document defines the categories of state in the frontend and the tool used for each category.

---

## State Categories

| Category | Tool | Location |
|---------|------|----------|
| Server state (public data) | React Server Components + `fetch` | Server |
| Server state (client mutations) | TanStack Query | Client |
| Auth session state | Auth.js `useSession` | Client |
| Form state | React Hook Form | Client |
| URL / navigation state | `useSearchParams`, `useRouter` | Client |
| Local UI state | `useState` | Client |
| Cross-component UI state | React Context (minimal) | Client |

---

## Decision Tree

```
Is this data fetched from the backend?
├── Yes → Is it only needed for initial render of a public page?
│   ├── Yes → Fetch in Server Component (no client state tool needed)
│   └── No → Is it user-specific or requires real-time updates?
│       ├── Yes → TanStack Query `useQuery`
│       └── No → Server Component with ISR
└── No → Is it form state?
    ├── Yes → React Hook Form
    └── No → Is it URL-sharable? (filters, pagination, tabs)
        ├── Yes → useSearchParams
        └── No → useState (or useReducer for complex state)
            └── Needed by multiple distant components?
                ├── Yes → React Context
                └── No → useState (local)
```

**Rule: Never add a global state library (Zustand, Redux, Jotai) unless `useState` + Context demonstrably becomes a maintenance problem.** For a portfolio site, it will not.

---

## Server State: React Server Components

The primary data-fetching mechanism for all public pages.

```typescript
// features/projects/project-grid.tsx — no client state involved
export async function ProjectGrid({ locale }: { locale: string }) {
  // fetch() with Next.js cache
  const projects = await fetch(`${process.env.API_URL}/v1/projects?status=published&locale=${locale}`, {
    next: { tags: ['projects'] },  // tag for revalidation
  }).then((r) => r.json())

  return <ul>{projects.map(...)}</ul>
}
```

This runs on the server. No `useState`, no `useEffect`, no TanStack Query.

---

## Server State: TanStack Query

Used in Client Components that need:
- Data that changes while the user is on the page
- Mutations with optimistic updates
- Background refetching

**Setup:**

```typescript
// src/app/[locale]/layout.tsx
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/query-client'

export default function LocaleLayout({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}
```

```typescript
// src/lib/query-client.ts
import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,  // 5 minutes
      retry: 1,
    },
  },
})
```

**Query hooks pattern:**

```typescript
// hooks/use-booking.ts
import { useQuery, useMutation } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'
import type { TimeSlot, BookingRequest } from '@repo/types'

export function useAvailableSlots(date: string, serviceId: string) {
  return useQuery({
    queryKey: ['booking', 'slots', date, serviceId],
    queryFn: () => apiClient.get<TimeSlot[]>(`/bookings/slots?date=${date}&service=${serviceId}`),
    enabled: !!date && !!serviceId,
  })
}

export function useSubmitBooking() {
  return useMutation({
    mutationFn: (data: BookingRequest) => apiClient.post('/bookings', data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['booking', 'slots'] }),
  })
}
```

---

## Auth State: Auth.js

Auth.js manages the visitor's session. Access session data via:

**Server Components:**
```typescript
import { auth } from '@/lib/auth/config'

export async function AccountPage() {
  const session = await auth()
  if (!session) redirect('/en')  // Should be caught by middleware

  return <div>Welcome, {session.user.name}</div>
}
```

**Client Components:**
```typescript
'use client'
import { useSession } from 'next-auth/react'

export function UserMenu() {
  const { data: session, status } = useSession()

  if (status === 'loading') return <Spinner />
  if (!session) return <SignInButton />
  return <Avatar user={session.user} />
}
```

The session object is **read-only** state. Mutations to user data go through Backend API calls.

---

## Form State: React Hook Form

All forms use React Hook Form with Zod validation.

```typescript
'use client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(5).max(200),
  message: z.string().min(20).max(2000),
})

type ContactFormData = z.infer<typeof contactSchema>

export function ContactForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
  })

  const mutation = useSubmitContact()

  return (
    <form onSubmit={handleSubmit((data) => mutation.mutate(data))}>
      <input {...register('name')} aria-describedby="name-error" />
      {errors.name && <span id="name-error" role="alert">{errors.name.message}</span>}
      {/* ... */}
    </form>
  )
}
```

**Rule:** Zod schemas used for form validation must match the backend's input validation schema. Schemas live in `packages/types/` and are imported by both frontend and backend.

---

## URL State

For state that should be shareable or survive page refresh (filters, search query, pagination), use URL search params:

```typescript
'use client'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'

export function ProjectFilters() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const setFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams)
    params.set(key, value)
    router.push(`${pathname}?${params.toString()}`)
  }

  return <select onChange={(e) => setFilter('tech', e.target.value)} />
}
```

---

## Local UI State

For ephemeral, component-local state that doesn't need to be shared:

```typescript
'use client'
import { useState } from 'react'

export function ReadMoreButton({ content }: { content: string }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <p>{expanded ? content : content.slice(0, 200) + '…'}</p>
      <button onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Show less' : 'Read more'}
      </button>
    </>
  )
}
```

---

## Context (Minimal Use Only)

Use React Context only for state that is:
1. Genuinely global (theme preference, current locale direction)
2. Needed by many components at different nesting levels
3. Changes infrequently

**Acceptable uses:**
- `ThemeContext` for dark/light mode
- RTL direction is handled via CSS (`dir` attribute on `<html>`) — not context

**Unacceptable uses:**
- Fetched data (use TanStack Query)
- Form state (use React Hook Form)
- Authentication (use Auth.js)
- Any state that could be URL state

---

## Related Documents

- [DATA_FETCHING.md](DATA_FETCHING.md) — Server-side fetching patterns
- [COMPONENT_ARCHITECTURE.md](COMPONENT_ARCHITECTURE.md) — Server/Client boundary
- [AUTHENTICATION_INTEGRATION.md](AUTHENTICATION_INTEGRATION.md) — Auth.js session
