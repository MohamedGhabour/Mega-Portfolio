# Admin API Client

---

## Overview

The Admin Panel uses **Axios** for all API communication. The choice of Axios over `fetch` is appropriate for the admin SPA because:
- Axios interceptors cleanly handle the JWT refresh pattern
- Request cancellation support (useful for rapid navigation)
- Automatic JSON serialization/deserialization
- Consistent error handling

---

## Axios Instance

```typescript
// src/lib/api/axios-client.ts
import axios, { AxiosInstance } from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1'

export const adminApiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,  // Include httpOnly refresh token cookie on all requests
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,  // 30 seconds
})
```

---

## JWT Interceptors

### Request Interceptor: Attach Access Token

```typescript
import { getAccessToken } from '@/lib/auth/token-store'

adminApiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)
```

### Response Interceptor: Refresh on 401

```typescript
import { refreshToken, logout } from '@/lib/auth/auth-actions'

let isRefreshing = false
let pendingQueue: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

function processQueue(error: unknown, token: string | null) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else if (token) resolve(token)
  })
  pendingQueue = []
}

adminApiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject })
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`
        return adminApiClient(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const newToken = await refreshToken()  // calls /auth/admin/refresh with cookie
      processQueue(null, newToken)
      originalRequest.headers.Authorization = `Bearer ${newToken}`
      return adminApiClient(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      logout()  // redirect to login
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)
```

---

## Token Store

```typescript
// src/lib/auth/token-store.ts
// In-memory storage only — never localStorage

let _accessToken: string | null = null

export function getAccessToken(): string | null {
  return _accessToken
}

export function setAccessToken(token: string): void {
  _accessToken = token
}

export function clearAccessToken(): void {
  _accessToken = null
}
```

---

## Domain-Specific API Modules

```typescript
// src/lib/api/projects.ts
import { adminApiClient } from './axios-client'
import type { Project, ProjectListItem, CreateProjectDTO, UpdateProjectDTO } from '@repo/types'

export const projectsApi = {
  list(params?: { status?: string; page?: number; limit?: number }) {
    return adminApiClient.get<ApiResponse<ProjectListItem[]>>('/projects', { params })
  },

  getById(id: string) {
    return adminApiClient.get<ApiResponse<Project>>(`/projects/${id}`)
  },

  create(data: CreateProjectDTO) {
    return adminApiClient.post<ApiResponse<Project>>('/projects', data)
  },

  update(id: string, data: UpdateProjectDTO) {
    return adminApiClient.put<ApiResponse<Project>>(`/projects/${id}`, data)
  },

  delete(id: string) {
    return adminApiClient.delete(`/projects/${id}`)
  },

  publish(id: string) {
    return adminApiClient.post(`/projects/${id}/publish`)
  },
}
```

---

## Error Handling

```typescript
// src/lib/api/handle-api-error.ts
import { AxiosError } from 'axios'
import { toast } from '@/components/ui/toast'

export function handleApiError(error: unknown): void {
  if (error instanceof AxiosError) {
    const message = error.response?.data?.error?.message ?? error.message

    if (error.response?.status === 403) {
      toast.error('You don\'t have permission to perform this action.')
      return
    }

    if (error.response?.status === 409) {
      toast.error(message)  // Conflict — show backend message
      return
    }

    toast.error(message ?? 'An unexpected error occurred.')
  } else {
    toast.error('An unexpected error occurred.')
    console.error(error)
  }
}
```

---

## Environment Variables

```bash
# apps/admin/.env.example
VITE_API_URL=http://localhost:4000/api/v1
```

In production, `VITE_API_URL` is `https://api.mohamed-ghabour.info/api/v1`.

---

## Related Documents

- [AUTHENTICATION.md](AUTHENTICATION.md) — Auth flow and token management
- [docs/03-BACKEND/API_DESIGN.md](../03-BACKEND/API_DESIGN.md) — Backend response format
