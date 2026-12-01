# Security Controls

---

## Input Validation

All incoming request data is validated with **Zod** before reaching business logic. The controller parses and validates; invalid data throws a `ZodError` caught by the error handler.

```typescript
// modules/projects/projects.dto.ts
import { z } from 'zod'

const localizedStringSchema = z.object({
  en: z.string().min(1).max(2000),
  ar: z.string().max(2000).default(''),
})

export const createProjectSchema = z.object({
  title: localizedStringSchema,
  summary: localizedStringSchema,
  content: localizedStringSchema.optional(),
  technologies: z.array(z.string().max(50)).max(30),
  liveUrl: z.string().url().optional().nullable(),
  sourceUrl: z.string().url().optional().nullable(),
  startDate: z.string().regex(/^\d{4}-\d{2}$/),  // YYYY-MM
  endDate: z.string().regex(/^\d{4}-\d{2}$/).optional().nullable(),
  status: z.enum(['draft', 'published']).default('draft'),
})
```

**Rule:** Never trust any value from `req.body`, `req.params`, `req.query`, or `req.headers` without Zod validation.

---

## NoSQL Injection Prevention

MongoDB is not vulnerable to SQL injection, but it is vulnerable to operator injection if unsanitized objects are passed to queries.

```typescript
// VULNERABLE — user can pass { $gt: "" } as email
const user = await UserModel.findOne({ email: req.body.email })

// SAFE — stringify and validate first
const email = z.string().email().parse(req.body.email)
const user = await UserModel.findOne({ email })
```

**Rules:**
1. Always validate inputs with Zod before using in queries
2. Use Mongoose's typed queries — they sanitize operators
3. Never pass raw `req.body` as a MongoDB query filter
4. Set `mongoose.set('sanitizeFilter', true)` to automatically strip `$` operators from query conditions

---

## Rate Limiting Configuration

```typescript
// middleware/rate-limiter.ts
import rateLimit from 'express-rate-limit'

export const rateLimiter = {
  // Global: all endpoints
  global: rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests' } },
  }),

  // Login: prevent brute force
  login: rateLimit({
    windowMs: 15 * 60 * 1000,  // 15 minutes
    max: 5,
    skipSuccessfulRequests: true,
  }),

  // Contact form
  contact: rateLimit({
    windowMs: 60 * 60 * 1000,  // 1 hour
    max: 5,
    keyGenerator: (req) => req.ip!,  // Per IP
  }),

  // Booking submission
  booking: rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 3,
  }),
}
```

---

## CORS Configuration

```typescript
app.use(cors({
  origin: (origin, callback) => {
    const allowed = [
      'https://mohamed-ghabour.info',
      'https://admin.mohamed-ghabour.info',
      ...(isDev ? ['http://localhost:3000', 'http://localhost:3001'] : []),
    ]
    if (!origin || allowed.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
  maxAge: 86400,  // 24 hours preflight cache
}))
```

---

## Helmet Security Headers

```typescript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'none'"],
      styleSrc: ["'none'"],
      imgSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  hsts: {
    maxAge: 63072000,
    includeSubDomains: true,
    preload: true,
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginEmbedderPolicy: false,  // Not needed for API
  crossOriginResourcePolicy: { policy: 'cross-origin' },  // Allow CDN
}))
```

The backend is an API server — it has minimal CSP requirements. Strict headers prevent any unexpected rendering.

---

## File Upload Validation

Before issuing a presigned URL:

```typescript
const ALLOWED_MIME_TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml',
  'video/mp4', 'video/webm',
  'application/pdf',
]

const MAX_SIZE_BYTES = 10 * 1024 * 1024  // 10 MB

export const uploadUrlSchema = z.object({
  filename: z.string().max(255).regex(/^[\w\-.]+$/),  // No path traversal characters
  mimeType: z.string().refine((v) => ALLOWED_MIME_TYPES.includes(v), 'File type not allowed'),
  size: z.number().int().positive().max(MAX_SIZE_BYTES, 'File exceeds 10 MB limit'),
})
```

After upload, the backend verifies the actual MIME type by checking file magic bytes:

```typescript
import { fileTypeFromBuffer } from 'file-type'

// Download first 4KB from R2 (enough for magic bytes)
const head = await r2Client.getObject({ Bucket, Key: storagePath, Range: 'bytes=0-4095' })
const detectedType = await fileTypeFromBuffer(head)

if (!ALLOWED_MIME_TYPES.includes(detectedType?.mime ?? '')) {
  // Delete the file from R2 and reject
  await r2Client.deleteObject({ Bucket, Key: storagePath })
  throw new ValidationError('Uploaded file type does not match declared type')
}
```

---

## Audit Logging

Every privileged mutating action generates an audit log entry:

```typescript
// shared/audit/audit.service.ts
interface AuditEntry {
  actorId: string
  actorEmail: string
  actorRole: string
  action: string
  resourceType: string
  resourceId?: string
  resourceTitle?: string
  changes?: Record<string, { before: unknown; after: unknown }>
  ipAddress: string
  userAgent: string
}

export async function logAudit(entry: AuditEntry): Promise<void> {
  await AuditLogModel.create({ ...entry, createdAt: new Date() })
}
```

**Actions logged:**
- `auth.admin_login`, `auth.admin_logout`, `auth.admin_failed_login`
- `project.created`, `project.updated`, `project.deleted`, `project.published`, `project.unpublished`
- `blog.created`, `blog.updated`, `blog.deleted`, `blog.published`
- `booking.confirmed`, `booking.cancelled`
- `contact.archived`, `contact.replied`
- `settings.updated`
- `admin_user.created`, `admin_user.deleted`
- `media.uploaded`, `media.deleted`

---

## Sensitive Data Protection

| Data | Protection |
|------|-----------|
| Admin passwords | bcrypt, cost factor 12 |
| TOTP secrets | AES-256-GCM encrypted at rest in DB |
| Backup codes | bcrypt-hashed |
| Refresh tokens | SHA-256 hash stored in DB; plaintext only in httpOnly cookie |
| Visitor emails | Stored in plaintext (required for functionality); not logged at DEBUG level |
| IP addresses | Stored for rate limiting and audit; not exposed in public API responses |

---

## Related Documents

- [AUTHENTICATION_MODULE.md](AUTHENTICATION_MODULE.md) — Auth middleware
- [docs/SECURITY/SECURITY_REVIEW.md](../SECURITY/SECURITY_REVIEW.md) — Full OWASP review
