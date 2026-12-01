# API Integration

This document defines the architecture of the API client used by the frontend to communicate with the Backend.

---

## Overview

The frontend never constructs fetch calls inline. All backend communication goes through the typed API client in `src/lib/api/`. This centralizes:
- Base URL configuration per environment
- Authentication token attachment
- Response parsing and validation
- Error normalization

---

## API Client Architecture

```typescript
// src/lib/api/client.ts

import { z } from 'zod'

const BASE_URL_SERVER = process.env.API_URL ?? 'http://localhost:4000/api/v1'
const BASE_URL_CLIENT = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1'

function getBaseUrl() {
  return typeof window === 'undefined' ? BASE_URL_SERVER : BASE_URL_CLIENT
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
})

async function handleResponse<T>(response: Response, schema?: z.ZodType<T>): Promise<T> {
  if (!response.ok) {
    let errorData: z.infer<typeof errorResponseSchema> | null = null
    try {
      errorData = errorResponseSchema.parse(await response.json())
    } catch {
      // Response body was not parseable JSON
    }
    throw new ApiError(
      response.status,
      errorData?.error.code ?? 'UNKNOWN_ERROR',
      errorData?.error.message ?? `HTTP ${response.status}`,
      errorData?.error.details
    )
  }

  const json = await response.json()
  const data = json.data ?? json  // unwrap envelope if present

  if (schema) {
    return schema.parse(data)
  }
  return data as T
}

class ApiClient {
  private async request<T>(
    method: string,
    path: string,
    options: {
      body?: unknown
      schema?: z.ZodType<T>
      headers?: Record<string, string>
      cache?: RequestCache
      next?: NextFetchRequestConfig
    } = {}
  ): Promise<T> {
    const url = `${getBaseUrl()}${path}`
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    const response = await fetch(url, {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: options.cache,
      next: options.next,
    })

    return handleResponse<T>(response, options.schema)
  }

  get<T>(path: string, options?: { schema?: z.ZodType<T>; next?: NextFetchRequestConfig }) {
    return this.request<T>('GET', path, options)
  }

  post<T>(path: string, body: unknown, options?: { schema?: z.ZodType<T> }) {
    return this.request<T>('POST', path, { body, ...options })
  }

  put<T>(path: string, body: unknown, options?: { schema?: z.ZodType<T> }) {
    return this.request<T>('PUT', path, { body, ...options })
  }

  patch<T>(path: string, body: unknown, options?: { schema?: z.ZodType<T> }) {
    return this.request<T>('PATCH', path, { body, ...options })
  }

  delete<T>(path: string) {
    return this.request<T>('DELETE', path)
  }
}

export const apiClient = new ApiClient()
```

---

## Base URL Configuration

| Environment | Server-Side URL | Client-Side URL |
|-------------|----------------|----------------|
| Local development | `http://localhost:4000/api/v1` | `http://localhost:4000/api/v1` |
| Docker Compose | `http://backend:4000/api/v1` | `https://api.mohamed-ghabour.info/api/v1` |
| Production | `http://backend:4000/api/v1` | `https://api.mohamed-ghabour.info/api/v1` |

The server-side URL uses the internal Docker hostname to avoid Cloudflare roundtrip. The client-side URL uses the public domain and goes through Cloudflare.

```bash
# apps/web/.env.local (development)
API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1

# apps/web/.env.production
API_URL=http://backend:4000/api/v1
NEXT_PUBLIC_API_URL=https://api.mohamed-ghabour.info/api/v1
```

---

## Domain-Specific API Modules

Each feature has its own module in `src/lib/api/`:

```typescript
// src/lib/api/projects.ts
import { apiClient } from './client'
import { projectListSchema, projectDetailSchema } from '@repo/types'
import type { Project, ProjectListItem } from '@repo/types'

export async function fetchProjects(params: {
  locale: string
  status?: 'published' | 'draft'
  limit?: number
}): Promise<ProjectListItem[]> {
  const query = new URLSearchParams({
    locale: params.locale,
    ...(params.status && { status: params.status }),
    ...(params.limit && { limit: String(params.limit) }),
  })

  return apiClient.get<ProjectListItem[]>(`/projects?${query}`, {
    schema: projectListSchema,
    next: { tags: ['projects'], revalidate: 3600 },
  })
}

export async function fetchProjectBySlug(slug: string, locale: string): Promise<Project> {
  return apiClient.get<Project>(`/projects/${slug}?locale=${locale}`, {
    schema: projectDetailSchema,
    next: { tags: ['projects', `project-${slug}`] },
  })
}
```

---

## Authentication Token Attachment

Visitor-authenticated Client Components (TanStack Query hooks) need to attach the session token to requests.

Auth.js exposes the session JWT via the client-side `getSession()` or `useSession()`. The API client for authenticated endpoints extends the base client:

```typescript
// src/lib/api/authenticated-client.ts
'use client'

import { getSession } from 'next-auth/react'
import { apiClient } from './client'

class AuthenticatedApiClient {
  private async getAuthHeaders(): Promise<Record<string, string>> {
    const session = await getSession()
    if (!session?.accessToken) return {}
    return { Authorization: `Bearer ${session.accessToken}` }
  }

  async get<T>(path: string) {
    const headers = await this.getAuthHeaders()
    return apiClient['request']<T>('GET', path, { headers })
  }

  async post<T>(path: string, body: unknown) {
    const headers = await this.getAuthHeaders()
    return apiClient['request']<T>('POST', path, { body, headers })
  }
}

export const authApiClient = new AuthenticatedApiClient()
```

This is only used in Client Components accessing visitor-protected endpoints (e.g., booking history).

---

## Error Response Handling

The backend returns errors in this format (defined in [docs/03-BACKEND/API_DESIGN.md](../03-BACKEND/API_DESIGN.md)):

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Project not found",
    "details": { "slug": "my-project" }
  }
}
```

The API client throws an `ApiError` with these fields. Callers handle errors based on the `status` or `code`:

```typescript
try {
  const project = await fetchProjectBySlug(slug, locale)
} catch (error) {
  if (error instanceof ApiError && error.status === 404) {
    notFound()  // Next.js 404 page
  }
  throw error  // propagate to error boundary
}
```

---

## Type Safety

All API responses are validated with Zod schemas from `packages/types/`. This catches backend contract changes at runtime (in development and staging) and provides full TypeScript inference.

```typescript
// packages/types/src/project.ts
import { z } from 'zod'

export const projectListItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.record(z.string(), z.string()),  // { en: '...', ar: '...' }
  summary: z.record(z.string(), z.string()),
  technologies: z.array(z.string()),
  coverImageUrl: z.string().url(),
  status: z.enum(['published', 'draft']),
  publishedAt: z.string().datetime().nullable(),
})

export type ProjectListItem = z.infer<typeof projectListItemSchema>
export const projectListSchema = z.array(projectListItemSchema)
```

---

## Related Documents

- [DATA_FETCHING.md](DATA_FETCHING.md) — When to use each fetch pattern
- [STATE_MANAGEMENT.md](STATE_MANAGEMENT.md) — TanStack Query setup
- [docs/03-BACKEND/API_DESIGN.md](../03-BACKEND/API_DESIGN.md) — Backend response format
