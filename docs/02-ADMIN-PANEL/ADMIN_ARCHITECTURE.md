# Admin Panel Architecture

---

## Why a Separate SPA

The Admin Panel is a completely separate application from the public frontend. This separation is an intentional security boundary:

1. **No code sharing with public routes:** Admin-specific code never ships to public visitors' browsers
2. **Independent deployment:** The admin SPA can be updated without touching the frontend
3. **Clear auth boundary:** The frontend uses Auth.js; the admin uses a custom JWT flow — no cross-contamination
4. **Subdomain isolation:** `admin.mohamed-ghabour.info` can have stricter Cloudflare WAF rules than the main domain

See [ADR-003](../../decisions/ADR-003-admin-panel-spa.md) for the full decision record.

---

## Vite Configuration

```typescript
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,  // No source maps in production (security)
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'query-vendor': ['@tanstack/react-query'],
          'editor': ['@tiptap/react', '@tiptap/starter-kit'],
        },
      },
    },
  },
})
```

---

## Application Shell

The shell wraps every admin page with the persistent layout:

```
┌─────────────────────────────────────────────────┐
│  Sidebar (navigation)   │  Header (user, logout) │
│  ─────────────────────  │  ────────────────────  │
│  Dashboard              │                        │
│  ─ Content             │                        │
│    ─ Projects          │   Main content area    │
│    ─ Blog              │                        │
│    ─ Skills            │                        │
│    ─ Experience        │                        │
│    ─ Services          │                        │
│  ─ Media Library       │                        │
│  ─ Bookings            │                        │
│  ─ Contacts            │                        │
│  ─ Settings            │                        │
│  ─ Audit Log           │                        │
└─────────────────────────────────────────────────┘
```

```typescript
// src/app.tsx
import { RouterProvider } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/lib/auth/auth-context'
import { queryClient } from '@/lib/query-client'
import { router } from '@/routes/router'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  )
}
```

---

## Routing

```typescript
// src/routes/router.tsx
import { createBrowserRouter } from 'react-router-dom'
import { ProtectedLayout } from '@/components/layout/protected-layout'
import { LoginPage } from '@/pages/auth/login'
import { MFAPage } from '@/pages/auth/mfa'
import { DashboardPage } from '@/pages/dashboard'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/login/mfa', element: <MFAPage /> },
  {
    path: '/',
    element: <ProtectedLayout />,  // Redirects to /login if not authenticated
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'projects', lazy: () => import('@/pages/content/projects') },
      { path: 'projects/new', lazy: () => import('@/pages/content/project-form') },
      { path: 'projects/:id/edit', lazy: () => import('@/pages/content/project-form') },
      { path: 'blog', lazy: () => import('@/pages/content/blog') },
      { path: 'blog/new', lazy: () => import('@/pages/content/blog-form') },
      { path: 'blog/:id/edit', lazy: () => import('@/pages/content/blog-form') },
      { path: 'skills', lazy: () => import('@/pages/content/skills') },
      { path: 'experience', lazy: () => import('@/pages/content/experience') },
      { path: 'services', lazy: () => import('@/pages/content/services') },
      { path: 'media', lazy: () => import('@/pages/media') },
      { path: 'bookings', lazy: () => import('@/pages/bookings') },
      { path: 'contacts', lazy: () => import('@/pages/contacts') },
      { path: 'settings', lazy: () => import('@/pages/settings') },
      { path: 'audit-log', lazy: () => import('@/pages/audit-log') },
    ],
  },
])
```

All routes under `/` use `lazy()` for code splitting — pages load on demand, not upfront.

---

## Protected Layout

```typescript
// src/components/layout/protected-layout.tsx
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/lib/auth/auth-context'
import { Sidebar } from './sidebar'
import { Header } from './header'

export function ProtectedLayout() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) return <FullPageSpinner />
  if (!isAuthenticated) return <Navigate to="/login" replace />

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
```

---

## State Management

| State | Tool |
|-------|------|
| Auth state (token, user) | React Context + localStorage |
| Server state | TanStack Query |
| Form state | React Hook Form |
| Local UI state | useState |

No global state library. The admin SPA is simple enough that Context + TanStack Query covers all needs.

---

## Module Structure

```
src/
├── pages/               # Route-level page components
│   ├── auth/
│   │   ├── login.tsx
│   │   └── mfa.tsx
│   ├── dashboard/
│   ├── content/
│   │   ├── projects/
│   │   ├── blog/
│   │   ├── skills/
│   │   ├── experience/
│   │   └── services/
│   ├── media/
│   ├── bookings/
│   ├── contacts/
│   ├── settings/
│   └── audit-log/
├── features/            # Feature-scoped components
├── components/          # Shared components
│   ├── layout/
│   │   ├── sidebar.tsx
│   │   ├── header.tsx
│   │   └── protected-layout.tsx
│   └── ui/              # Shared primitives
├── lib/
│   ├── api/             # Axios client and domain modules
│   ├── auth/            # Auth context and hooks
│   └── query-client.ts
├── hooks/
└── types/
```

---

## Related Documents

- [AUTHENTICATION.md](AUTHENTICATION.md) — Auth flow
- [RBAC_AND_PERMISSIONS.md](RBAC_AND_PERMISSIONS.md) — Role-based access
- [API_CLIENT.md](API_CLIENT.md) — Axios setup
