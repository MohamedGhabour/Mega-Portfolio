# Backend Architecture

---

## Modular Monolith

The backend is a **modular monolith**: a single deployable Node.js process, internally organized into feature modules with clear boundaries. This is distinct from:

- An unstructured monolith (no boundaries — `src/routes.ts` has everything)
- Microservices (separate processes, separate deployments)

The modular monolith is correct for a solo developer building a portfolio platform. If a module grows or needs independent scaling, it can be extracted into a separate service without rewriting it. See [ADR-007](../../decisions/ADR-007-modular-monolith-backend.md).

---

## Module Structure

Each module follows this internal layout:

```
modules/projects/
├── projects.router.ts      # Express Router — routes and middleware
├── projects.controller.ts  # Request handlers — thin, delegates to service
├── projects.service.ts     # Business logic — validation, transforms, DB calls
├── projects.model.ts       # Mongoose schema and model
├── projects.dto.ts         # Zod schemas for request validation
├── projects.types.ts       # TypeScript types local to this module
└── projects.test.ts        # Unit tests for the service
```

**Rule:** Modules communicate through their service's public interface. `projects.service.ts` can call `media.service.ts` for asset resolution, but never imports `media.model.ts` directly.

---

## Express Application Setup

```typescript
// src/server.ts
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import { pinoHttp } from 'pino-http'
import { rateLimiter } from './middleware/rate-limiter'
import { errorHandler } from './middleware/error-handler'
import { requestId } from './middleware/request-id'
import { authRouter } from './modules/auth/auth.router'
import { projectsRouter } from './modules/projects/projects.router'
// ... other routers

export function createApp() {
  const app = express()

  // Security headers
  app.use(helmet())

  // CORS
  app.use(cors({
    origin: [
      'https://mohamed-ghabour.info',
      'https://admin.mohamed-ghabour.info',
      ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000', 'http://localhost:3001'] : []),
    ],
    credentials: true,  // Allow cookies (refresh token)
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }))

  // Request parsing
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  // Request ID (correlation)
  app.use(requestId)

  // Structured logging
  app.use(pinoHttp({ logger }))

  // Global rate limiting
  app.use(rateLimiter.global)

  // Routes
  app.get('/health', healthHandler)
  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1/projects', projectsRouter)
  // ... other routes

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: 'Route not found' } })
  })

  // Error handler (must be last)
  app.use(errorHandler)

  return app
}
```

---

## Middleware Stack

Requests pass through this middleware stack in order:

```
Incoming Request
  │
  ├─ Helmet (security headers)
  ├─ CORS
  ├─ Body parsing (JSON, URL-encoded)
  ├─ Request ID injection (X-Request-ID header)
  ├─ pino-http (structured request logging)
  ├─ Global rate limiter (100 req/min per IP)
  │
  ├─ [route-specific middleware]
  │   ├─ requireAuth (verify JWT, attach user to req)
  │   ├─ requireRole(['super_admin']) (check role)
  │   └─ Per-route rate limiter (stricter, for sensitive endpoints)
  │
  ├─ Controller (validate input with Zod, call service)
  │
  └─ Error handler (catch all throws, format response)
```

---

## Request Lifecycle

```typescript
// Example: POST /api/v1/projects

// 1. Router
router.post('/', requireAuth, requireRole(['super_admin', 'editor']), projectsController.create)

// 2. Controller
async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const dto = createProjectSchema.parse(req.body)  // Zod validation — throws on error
    const project = await projectsService.create(dto, req.user!)
    res.status(201).json({ data: project })
  } catch (error) {
    next(error)  // Passes to error handler
  }
}

// 3. Service
async function create(dto: CreateProjectDTO, actor: RequestUser): Promise<Project> {
  // Business logic
  const slug = dto.slug ?? generateSlug(dto.title.en)
  const existing = await ProjectModel.findOne({ slug })
  if (existing) throw new ConflictError('Slug already exists')

  const project = await ProjectModel.create({ ...dto, slug })
  await auditService.log({ actor, action: 'project.created', resource: project })
  return project.toObject()
}

// 4. Error handler
function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  const requestId = req.id

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid request data', details: err.errors }
    })
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message }
    })
  }

  logger.error({ requestId, err }, 'Unhandled error')
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } })
}
```

---

## AppError Hierarchy

```typescript
// src/shared/errors/app-error.ts

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super('RESOURCE_NOT_FOUND', `${resource} not found`, 404)
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message, 409)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super('FORBIDDEN', message, 403)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super('UNAUTHORIZED', message, 401)
  }
}
```

---

## Module Boundaries

| Module | Responsibility | External Dependencies |
|--------|---------------|----------------------|
| `auth` | Token issuance, session management | `users`, Google OAuth |
| `users` | User records for visitors | — |
| `projects` | Project CRUD, publishing | `media`, `audit` |
| `blog` | Blog post CRUD, publishing | `media`, `audit` |
| `skills` | Skill management | `audit` |
| `experience` | Experience timeline | `audit` |
| `services` | Service definitions | `audit` |
| `contact` | Inquiry storage and management | `audit`, email |
| `bookings` | Booking flow, availability | `services`, email, `audit` |
| `media` | Upload URL generation, asset records | R2 |
| `settings` | Site settings, SEO, social links | `audit` |
| `social` | GitHub/social data caching | GitHub API |
| `audit` | Audit log persistence | — |

---

## Related Documents

- [API_DESIGN.md](API_DESIGN.md) — REST conventions
- [SECURITY_CONTROLS.md](SECURITY_CONTROLS.md) — Auth middleware
- [LOGGING_AND_MONITORING.md](LOGGING_AND_MONITORING.md) — pino setup
