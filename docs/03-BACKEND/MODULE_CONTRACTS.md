# Module API Contracts

Complete API contracts for all backend modules. Format: `METHOD /path` with auth requirements, request schema, response schema, and error codes.

**Legend:**
- `[public]` — no authentication required
- `[visitor]` — requires visitor access token
- `[admin]` — requires admin access token (any admin role)
- `[super_admin]` — requires super_admin role

---

## Auth Module

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/google` | [public] | Exchange Google ID token for backend JWT |
| POST | `/auth/visitor/refresh` | [public] | Refresh visitor access token |
| POST | `/auth/visitor/logout` | [visitor] | Revoke visitor session |
| POST | `/auth/admin/login` | [public] | Step 1: email + password |
| POST | `/auth/admin/mfa` | [public] | Step 2: TOTP verification |
| POST | `/auth/admin/refresh` | [public] | Refresh admin access token (via cookie) |
| POST | `/auth/admin/logout` | [admin] | Revoke admin session |
| POST | `/auth/admin/mfa/enroll` | [admin] | Begin TOTP enrollment |
| POST | `/auth/admin/mfa/verify-enrollment` | [admin] | Complete TOTP enrollment |
| POST | `/auth/admin/password-reset/request` | [public] | Request password reset email |
| POST | `/auth/admin/password-reset/confirm` | [public] | Submit new password with reset token |

---

## Projects Module

### GET /api/v1/projects [public]

```
Query: ?status=published&locale=en&page=1&limit=25&sort=-publishedAt
Response 200:
{
  "data": [
    {
      "id": "...",
      "slug": "my-project",
      "title": { "en": "...", "ar": "..." },
      "summary": { "en": "...", "ar": "..." },
      "technologies": ["React", "Node.js"],
      "coverImage": { "id": "...", "url": "...", "alt": "..." },
      "status": "published",
      "publishedAt": "2026-12-01T00:00:00Z"
    }
  ],
  "meta": { "total": 12, "page": 1, "limit": 25, "totalPages": 1 }
}
```

### GET /api/v1/projects/:slug [public]

```
Response 200: { "data": { ... full project ... } }
Response 404: { "error": { "code": "RESOURCE_NOT_FOUND", "message": "Project not found" } }
```

### POST /api/v1/projects [admin]

```
Request:
{
  "title": { "en": "Required", "ar": "Optional" },
  "summary": { "en": "Required", "ar": "" },
  "content": { "en": "", "ar": "" },
  "technologies": [],
  "liveUrl": null,
  "sourceUrl": null,
  "coverImage": null,
  "startDate": "2026-01",
  "status": "draft"
}
Response 201: { "data": { ... created project ... } }
Response 400: Validation error
Response 409: Slug already exists
```

### PUT /api/v1/projects/:id [admin]

```
Request: Same as POST (full replacement)
Response 200: { "data": { ... updated project ... } }
```

### DELETE /api/v1/projects/:id [super_admin]

```
Response 204: (no body) — soft delete
```

### POST /api/v1/projects/:id/publish [admin]

```
Response 200: { "data": { "status": "published", "publishedAt": "..." } }
// Side effect: calls frontend revalidation endpoint
```

---

## Blog Module

### GET /api/v1/blog [public]

```
Query: ?status=published&tag=typescript&page=1&limit=25
Response: Same structure as projects list
```

### GET /api/v1/blog/:slug [public]

```
Response 200: { "data": { ... full blog post ... } }
```

### POST /api/v1/blog [admin]

```
Request:
{
  "title": { "en": "Required" },
  "summary": { "en": "Required" },
  "content": { "en": "<p>...</p>" },
  "tags": ["typescript", "react"],
  "status": "draft"
}
Response 201: { "data": { ... } }
```

### PUT /api/v1/blog/:id [admin]

### DELETE /api/v1/blog/:id [super_admin]

---

## Skills Module

### GET /api/v1/skills [public]

```
Response 200:
{
  "data": [
    {
      "id": "...",
      "name": { "en": "React", "ar": "رياكت" },
      "category": { "en": "Frontend", "ar": "الواجهة الأمامية" },
      "proficiency": 5,
      "order": 1
    }
  ]
}
```

### POST /api/v1/skills [admin]

### PUT /api/v1/skills/:id [admin]

### DELETE /api/v1/skills/:id [super_admin]

### PUT /api/v1/skills/reorder [admin]

```
Request: { "order": [{ "id": "...", "order": 1 }, ...] }
Response 200: { "data": { "message": "Reordered" } }
```

---

## Experience Module

### GET /api/v1/experience [public]

```
Response 200: { "data": [ { ... experience entries sorted by startDate desc ... } ] }
```

### POST /api/v1/experience [admin]

### PUT /api/v1/experience/:id [admin]

### DELETE /api/v1/experience/:id [super_admin]

---

## Services Module

### GET /api/v1/services [public]

```
Query: ?bookingEnabled=true (filter to bookable services only)
Response 200: { "data": [ { ... services ... } ] }
```

### POST /api/v1/services [admin]

### PUT /api/v1/services/:id [admin]

### DELETE /api/v1/services/:id [super_admin]

---

## Contact Module

### POST /api/v1/contact [public]

```
Request:
{
  "name": "Visitor Name",
  "email": "visitor@example.com",
  "subject": "Project inquiry",
  "message": "I'd like to discuss a project..."
}
Response 201: { "data": { "message": "Inquiry submitted" } }
Response 429: Rate limit exceeded
```

**Side effects:** Sends email notification to admin, sends confirmation email to visitor.

### GET /api/v1/contact [super_admin]

```
Query: ?status=new&page=1&limit=25
Response: { "data": [...], "meta": { ... } }
```

### GET /api/v1/contact/:id [super_admin]

```
Response 200: { "data": { ... full inquiry ... } }
Side effect: Sets status to "read" if was "new"
```

### PATCH /api/v1/contact/:id/status [super_admin]

```
Request: { "status": "archived" | "replied" | "spam" }
Response 200: { "data": { "status": "archived" } }
```

---

## Bookings Module

### GET /api/v1/bookings/availability/month [public]

```
Query: ?year=2026&month=12&service=serviceId
Response 200:
{
  "data": {
    "2026-12-01": true,
    "2026-12-02": false,
    "2026-12-03": true
  }
}
```

### GET /api/v1/bookings/slots [public]

```
Query: ?date=2026-12-01&service=serviceId
Response 200:
{
  "data": [
    { "id": "slot-id", "startUtc": "2026-12-01T09:00:00Z", "endUtc": "2026-12-01T10:00:00Z" }
  ]
}
```

### POST /api/v1/bookings [public]

```
Request:
{
  "serviceId": "...",
  "slotId": "...",
  "visitorName": "...",
  "visitorEmail": "...",
  "visitorTimezone": "Africa/Cairo",
  "message": "Optional"
}
Response 201: { "data": { "bookingId": "...", "status": "pending" } }
Response 409: Slot no longer available
Response 429: Rate limit exceeded (3 bookings per hour per email)
```

### GET /api/v1/bookings [admin]

```
Query: ?status=pending&page=1
Response: { "data": [...], "meta": {...} }
```

### POST /api/v1/bookings/:id/confirm [super_admin]

```
Response 200: { "data": { "status": "confirmed" } }
Side effect: Sends confirmation email to visitor
```

### POST /api/v1/bookings/:id/cancel [super_admin]

```
Request: { "reason": "Optional reason" }
Response 200: { "data": { "status": "cancelled" } }
Side effect: Sends cancellation email to visitor
```

---

## Media Module

### POST /api/v1/media/upload-url [admin]

```
Request:
{
  "filename": "project-screenshot.png",
  "mimeType": "image/png",
  "size": 524288
}
Response 200:
{
  "data": {
    "uploadUrl": "https://r2.example.com/...",
    "assetId": "...",
    "publicUrl": "https://cdn.example.com/..."
  }
}
Response 400: Invalid file type or size exceeds 10MB
```

### POST /api/v1/media/confirm [admin]

```
Request: { "assetId": "..." }
Response 200: { "data": { ... MediaAsset ... } }
```

### GET /api/v1/media [admin]

```
Query: ?type=image&page=1&limit=50
Response: { "data": [...], "meta": {...} }
```

### DELETE /api/v1/media/:id [super_admin]

```
Response 204: Deleted
Response 409: { "error": { "code": "ASSET_IN_USE", "details": { "references": [...] } } }
```

---

## Settings Module

### GET /api/v1/settings/seo [super_admin]

### PUT /api/v1/settings/seo [super_admin]

### GET /api/v1/settings/seo/pages [super_admin]

### PUT /api/v1/settings/seo/pages/:pageKey [super_admin]

### GET /api/v1/settings/social [public]

```
Response 200: { "data": [ { "platform": "github", "url": "...", "visible": true } ] }
```

### PUT /api/v1/settings/social [super_admin]

### GET /api/v1/settings/working-hours [admin]

### PUT /api/v1/settings/working-hours [super_admin]

### GET /api/v1/settings/blocked-dates [admin]

### POST /api/v1/settings/blocked-dates [super_admin]

### DELETE /api/v1/settings/blocked-dates/:id [super_admin]

---

## Audit Module

### GET /api/v1/admin/audit-log [super_admin]

```
Query: ?actor=userId&action=project.published&from=2026-01-01&page=1
Response: { "data": [...], "meta": {...} }
```

---

## Admin Users Module

### GET /api/v1/admin/users [super_admin]

### POST /api/v1/admin/users [super_admin]

```
Request: { "email": "...", "password": "...", "role": "editor" }
```

### PUT /api/v1/admin/users/:id [super_admin]

### DELETE /api/v1/admin/users/:id [super_admin]
