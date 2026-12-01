# RBAC and Permissions

---

## Critical Security Principle

**UI permission controls are UX, not security.**

Hiding a button, disabling an input, or not rendering a navigation item does NOT prevent an attacker with a valid token from performing the action directly via the API. All authorization is enforced server-side on every request by the Backend.

The Admin Panel's role-based UI is a convenience for the editor user experience. The Backend's permission checks are the actual security boundary.

---

## Role Definitions

### Super Admin

The portfolio owner. Full access to everything.

**Capabilities:**
- All content operations (create, edit, delete, publish)
- All media operations
- Booking management
- Contact inquiry management
- Settings (global SEO, social links, working hours)
- User management (create editors, change passwords)
- Audit log access
- API key management

### Editor

A trusted collaborator helping with content creation.

**Capabilities:**
- Create and edit content (projects, blog posts, skills, experience, services)
- Upload media (no delete)
- View bookings (no confirm/cancel)
- View contacts (no reply/archive)
- NO access to: settings, users, audit log, API keys

---

## Permission Matrix

| Action | Super Admin | Editor |
|--------|-------------|--------|
| **Projects** | | |
| Create project | ✅ | ✅ |
| Edit project | ✅ | ✅ |
| Delete project (soft) | ✅ | ❌ |
| Publish/unpublish | ✅ | ✅ |
| **Blog** | | |
| Create post | ✅ | ✅ |
| Edit post | ✅ | ✅ |
| Delete post (soft) | ✅ | ❌ |
| Publish/unpublish | ✅ | ✅ |
| **Skills/Experience/Services** | | |
| Create | ✅ | ✅ |
| Edit | ✅ | ✅ |
| Delete | ✅ | ❌ |
| **Media** | | |
| Upload | ✅ | ✅ |
| Delete | ✅ | ❌ |
| **Bookings** | | |
| View list | ✅ | ✅ |
| Confirm booking | ✅ | ❌ |
| Cancel booking | ✅ | ❌ |
| Configure availability | ✅ | ❌ |
| **Contacts** | | |
| View list | ✅ | ✅ |
| Mark as read/archived | ✅ | ❌ |
| Reply | ✅ | ❌ |
| **Settings** | | |
| Global SEO | ✅ | ❌ |
| Social links | ✅ | ❌ |
| Working hours | ✅ | ❌ |
| **Users** | | |
| Create editor | ✅ | ❌ |
| Change editor password | ✅ | ❌ |
| **Audit Log** | | |
| View | ✅ | ❌ |

---

## Route-Level Guards (UI)

```typescript
// src/lib/auth/use-permission.ts
import { useAuth } from './auth-context'

type Permission =
  | 'content:delete'
  | 'bookings:manage'
  | 'contacts:manage'
  | 'settings:manage'
  | 'users:manage'
  | 'audit:view'

const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  super_admin: ['content:delete', 'bookings:manage', 'contacts:manage', 'settings:manage', 'users:manage', 'audit:view'],
  editor: [],
}

export function usePermission(permission: Permission): boolean {
  const { user } = useAuth()
  if (!user) return false
  return ROLE_PERMISSIONS[user.role]?.includes(permission) ?? false
}
```

```typescript
// Usage in components
export function DeleteProjectButton({ id }) {
  const canDelete = usePermission('content:delete')

  if (!canDelete) return null  // Don't render at all — not just disabled

  return <Button variant="danger" onClick={() => deleteProject(id)}>Delete</Button>
}
```

```typescript
// Route-level guard
function SettingsRoute() {
  const canManageSettings = usePermission('settings:manage')
  if (!canManageSettings) return <Navigate to="/" replace />
  return <SettingsPage />
}
```

---

## Backend Authorization (The Real Enforcement)

The Backend checks the JWT's `role` claim on every request requiring a permission.

```
// Backend middleware (documented here for reference)

DELETE /api/v1/projects/:id
  → requireAuth (valid JWT)
  → requireRole(['super_admin'])  (Editors get 403 Forbidden)
  → handle delete

GET /api/v1/settings
  → requireAuth
  → requireRole(['super_admin'])
  → return settings
```

**403 responses from the backend:** The Admin Panel handles 403 by showing "You don't have permission to perform this action" and not retrying. The Backend 403 is the authoritative rejection — not the UI guard.

---

## Token Claims

The JWT issued by the backend includes:

```json
{
  "sub": "user-id",
  "email": "admin@example.com",
  "role": "super_admin",
  "type": "admin_access",
  "iat": 1700000000,
  "exp": 1700000900
}
```

The `role` claim is embedded in the signed token. It cannot be modified client-side without invalidating the signature.

---

## Audit Log

Every privileged action performed by any role is recorded in the audit log:
- Actor (user ID, email, role)
- Action (create, update, delete, publish, login, logout)
- Resource type and ID
- Before/after values (for updates)
- Timestamp
- IP address

Editors' actions are also logged. Super Admin can review the audit log; Editors cannot.

---

## Related Documents

- [AUTHENTICATION.md](AUTHENTICATION.md) — JWT and session management
- [docs/03-BACKEND/SECURITY_CONTROLS.md](../03-BACKEND/SECURITY_CONTROLS.md) — Backend authorization enforcement
