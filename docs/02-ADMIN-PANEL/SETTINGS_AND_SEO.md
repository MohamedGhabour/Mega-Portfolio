# Settings and SEO

---

## Settings Overview

The settings section is accessible only to Super Admin. It manages:
- Global site SEO defaults
- Per-page SEO overrides
- Social links
- Working hours and blocked dates (see BOOKING_MANAGEMENT.md)
- User management
- Audit log

---

## Global SEO Settings

```typescript
interface GlobalSEOSettings {
  siteName: LocalizedString           // used in title templates
  defaultTitle: LocalizedString       // fallback page title
  defaultDescription: LocalizedString // fallback meta description
  defaultOgImage: MediaAsset          // fallback OG image
  twitterHandle?: string              // @handle for Twitter cards
  googleVerification?: string         // Google Search Console verification code
}
```

```
GET  /api/v1/settings/seo         → get global SEO settings
PUT  /api/v1/settings/seo         → update global SEO settings
```

---

## Per-Page SEO Overrides

Static pages (About, Services, Contact, Home) have SEO override slots stored in settings:

```typescript
interface PageSEOOverride {
  pageKey: 'home' | 'about' | 'services' | 'contact' | 'blog' | 'projects'
  title?: LocalizedString
  description?: LocalizedString
  ogImage?: MediaAsset
}
```

```
GET  /api/v1/settings/seo/pages            → list all page overrides
PUT  /api/v1/settings/seo/pages/:pageKey   → update a page override
```

Content entities (projects, blog posts) have their own SEO fields in the content form — not managed here.

---

## Localization Management

The settings page has a Localization section showing which content entities have Arabic translations and which don't. This is a reporting view — it doesn't allow editing translations inline (that's done in the content forms).

```
GET /api/v1/settings/i18n/status   → translation coverage per entity
Response:
{
  data: {
    projects: { total: 12, translatedToAr: 8 },
    blog: { total: 25, translatedToAr: 10 },
    skills: { total: 30, translatedToAr: 30 }
  }
}
```

---

## Audit Log Viewer

The audit log page shows a chronological list of all admin actions.

```typescript
interface AuditLogEntry {
  id: string
  actorId: string
  actorEmail: string
  actorRole: string
  action: string              // e.g., 'project.published', 'booking.confirmed'
  resourceType: string        // 'project', 'blog', 'booking', etc.
  resourceId: string
  resourceTitle?: string      // human-readable identifier
  changes?: Record<string, { before: unknown; after: unknown }>
  ipAddress: string
  userAgent: string
  createdAt: string
}
```

### Audit Log UI

- Chronological list (newest first)
- Filter by: actor, action type, resource type, date range
- Expandable rows showing before/after changes
- Export to CSV (Phase 6+)

```
GET /api/v1/admin/audit-log
  Query: ?actor=userId&action=project.published&from=2026-01-01&to=2026-12-31&page=1
```

---

## User Management

Super Admin can create and manage Editor accounts.

```typescript
interface AdminUser {
  id: string
  email: string
  role: 'super_admin' | 'editor'
  mfaEnrolled: boolean
  lastLoginAt?: string
  createdAt: string
}
```

```
GET    /api/v1/admin/users              → list admin users
POST   /api/v1/admin/users              → create editor account
PUT    /api/v1/admin/users/:id          → update (email, role)
POST   /api/v1/admin/users/:id/reset-mfa → force MFA re-enrollment
DELETE /api/v1/admin/users/:id          → deactivate editor account
```

**Note:** There is exactly one Super Admin. The Super Admin role cannot be deleted or transferred via the API — it's set directly in the database during initial setup.

---

## Related Documents

- [RBAC_AND_PERMISSIONS.md](RBAC_AND_PERMISSIONS.md) — Who can access settings
- [BOOKING_MANAGEMENT.md](BOOKING_MANAGEMENT.md) — Working hours settings
- [docs/03-BACKEND/MODULE_CONTRACTS.md](../03-BACKEND/MODULE_CONTRACTS.md) — Settings API
