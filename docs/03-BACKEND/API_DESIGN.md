# API Design

---

## REST Conventions

### URL Structure

```
/api/v1/{resource}              → collection
/api/v1/{resource}/{id}         → single resource
/api/v1/{resource}/{id}/{sub}   → sub-resource
```

**Rules:**
- Nouns, not verbs: `/projects`, not `/getProjects`
- Plural nouns: `/projects`, `/blog`, `/skills`
- Lowercase kebab-case: `/blog-posts` not `/blogPosts`
- Sub-resources for nested operations: `/projects/:id/publish`

### HTTP Methods

| Method | Meaning | Idempotent |
|--------|---------|-----------|
| `GET` | Retrieve | Yes |
| `POST` | Create | No |
| `PUT` | Replace entire resource | Yes |
| `PATCH` | Partial update | No (can be) |
| `DELETE` | Delete | Yes |

### Status Codes

| Code | Usage |
|------|-------|
| 200 | Successful GET, PUT, PATCH |
| 201 | Successful POST (resource created) |
| 204 | Successful DELETE (no body) |
| 400 | Validation error (Zod) |
| 401 | Missing or invalid JWT |
| 403 | Valid JWT but insufficient role |
| 404 | Resource not found |
| 409 | Conflict (duplicate slug, booking slot taken) |
| 422 | Semantic validation failure |
| 429 | Rate limit exceeded |
| 500 | Unhandled server error |

---

## API Versioning

All routes are versioned at `/api/v1/`. When a breaking change is required:
1. Create `/api/v2/` for the changed endpoint
2. Maintain `/api/v1/` with the old behavior for a deprecation period
3. Document the migration in the changelog

Non-breaking additions (new optional fields, new endpoints) do not require a version bump.

---

## Standard Response Envelope

### Success Response

```json
{
  "data": { /* resource or array */ },
  "meta": { /* optional pagination, counts */ }
}
```

### Error Response

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description",
    "details": [ /* optional — validation field errors */ ]
  }
}
```

### Paginated Response

```json
{
  "data": [ /* array of items */ ],
  "meta": {
    "total": 42,
    "page": 1,
    "limit": 25,
    "totalPages": 2,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

## Pagination

Cursor-based pagination is not implemented in Phase 3. Offset-based pagination is sufficient for the expected data volumes.

```
GET /api/v1/projects?page=1&limit=25&status=published
```

| Parameter | Default | Maximum | Description |
|-----------|---------|---------|-------------|
| `page` | 1 | — | Page number (1-indexed) |
| `limit` | 25 | 100 | Items per page |

---

## Filtering and Sorting

```
GET /api/v1/projects?status=published&sort=-publishedAt
GET /api/v1/blog?tag=typescript&page=2
GET /api/v1/contact?status=new
```

Sort parameter uses `+field` (ascending) or `-field` (descending).

---

## Localization in API

Content responses include all translations. The frontend selects the appropriate language:

```json
{
  "data": {
    "id": "...",
    "title": {
      "en": "My Portfolio Project",
      "ar": "مشروع المحفظة"
    },
    "summary": {
      "en": "A full-stack web application...",
      "ar": "تطبيق ويب متكامل..."
    }
  }
}
```

**Rationale:** Returning all translations in one response avoids a second API call when switching languages. The payload overhead is minimal for text content.

---

## OpenAPI Documentation

The backend exposes OpenAPI 3.0 documentation in development and staging:

```
GET /api/v1/docs       → Swagger UI
GET /api/v1/openapi    → OpenAPI JSON spec
```

Generated automatically from route and schema definitions.

**Tool:** `swagger-jsdoc` to generate spec from JSDoc annotations, `swagger-ui-express` for the UI.

**Rule:** OpenAPI docs are disabled in production (avoid exposing API surface area).

---

## Request ID Correlation

Every request gets a unique ID injected by middleware:

```typescript
// middleware/request-id.ts
import { v4 as uuid } from 'uuid'

export function requestId(req, res, next) {
  req.id = req.headers['x-request-id'] ?? uuid()
  res.setHeader('X-Request-ID', req.id)
  next()
}
```

This ID appears in every log line for a request, making it easy to trace a request through the logs.

---

## Health Endpoint

```
GET /health

Response 200:
{
  "status": "ok",
  "version": "1.0.0",
  "timestamp": "2026-12-01T10:00:00.000Z",
  "database": "connected",
  "uptime": 3600
}

Response 503 (database down):
{
  "status": "degraded",
  "database": "disconnected"
}
```

---

## Related Documents

- [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) — Middleware stack
- [MODULE_CONTRACTS.md](MODULE_CONTRACTS.md) — Complete API contracts
