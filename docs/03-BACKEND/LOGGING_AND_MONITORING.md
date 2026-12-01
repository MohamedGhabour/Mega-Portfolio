# Logging and Monitoring

---

## Logging with pino

**Package:** `pino` with `pino-pretty` (dev only)

```typescript
// infrastructure/logger.ts
import pino from 'pino'

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  transport: process.env.NODE_ENV === 'development'
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined,
  // Production: JSON to stdout, collected by Docker/systemd
})
```

---

## Log Structure

Every log entry is structured JSON in production:

```json
{
  "level": 30,
  "time": 1733040000000,
  "pid": 12345,
  "hostname": "vps-prod",
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "method": "POST",
  "url": "/api/v1/projects",
  "statusCode": 201,
  "duration": 45,
  "msg": "Request completed"
}
```

---

## Request Logging Middleware

```typescript
// middleware/request-logger.ts
import { logger } from '../infrastructure/logger'

export function requestLogger(req, res, next) {
  const start = Date.now()
  const reqLogger = logger.child({ requestId: req.id })

  reqLogger.debug({ method: req.method, url: req.url, userAgent: req.headers['user-agent'] }, 'Incoming request')

  res.on('finish', () => {
    const duration = Date.now() - start
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'
    reqLogger[level](
      { method: req.method, url: req.url, statusCode: res.statusCode, duration },
      'Request completed',
    )
  })

  req.logger = reqLogger
  next()
}
```

---

## Correlation IDs

Every request gets a unique `requestId` from the [request-id middleware](API_DESIGN.md). The logger child binds this ID, so every log line within a request lifecycle shares the same `requestId`.

This makes it possible to trace all log lines for a single failing request with:

```bash
grep '"requestId":"550e8400-e29b-41d4-a716-446655440000"' /var/log/mega-portfolio/app.log
```

---

## Error Logging

Errors are logged in the global error handler:

```typescript
// middleware/error-handler.ts
app.use((err, req, res, next) => {
  const reqLogger = req.logger ?? logger

  if (err instanceof AppError) {
    // Expected operational errors — log at warn
    reqLogger.warn({ statusCode: err.statusCode, code: err.code }, err.message)
    return res.status(err.statusCode).json({ error: { code: err.code, message: err.message } })
  }

  // Unexpected errors — log full stack trace at error
  reqLogger.error({ err }, 'Unhandled error')
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } })
})
```

---

## Health Endpoint

```
GET /health
```

Returns the application's operational status. Used by Docker healthcheck and load balancer probes.

```typescript
router.get('/health', async (req, res) => {
  const dbState = mongoose.connection.readyState  // 1 = connected
  const isHealthy = dbState === 1

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    version: process.env.npm_package_version,
    timestamp: new Date().toISOString(),
    database: dbState === 1 ? 'connected' : 'disconnected',
    uptime: Math.floor(process.uptime()),
  })
})
```

---

## Log Levels

| Level | When to use |
|-------|-------------|
| `debug` | Detailed trace info for development (filtered in prod) |
| `info` | Successful requests, startup events, scheduled job completions |
| `warn` | Expected client errors (400, 401, 403, 404, 429), retried operations |
| `error` | Unexpected server errors (5xx), external service failures, DB connection issues |
| `fatal` | Startup failures that prevent the app from running |

---

## What NOT to Log

- Passwords, tokens, secrets, or API keys
- Full request bodies containing personal data (log field names, not values)
- IP addresses at debug level (only in audit log and rate limiter)
- Stack traces at warn level (stack is logged at error/fatal only)

---

## Production Log Collection

Logs are written to stdout/stderr as JSON. Docker captures them and they can be forwarded with:

- **Hostinger VPS**: `journald` via Docker logging driver, or `docker logs` manually
- **Future**: Ship to a log aggregation service (Logtail, Datadog, etc.) — not configured in Phase 3

```yaml
# docker-compose.yml logging config
services:
  backend:
    logging:
      driver: "json-file"
      options:
        max-size: "50m"
        max-file: "5"
```

---

## Related Documents

- [docs/04-INFRASTRUCTURE/MONITORING.md](../04-INFRASTRUCTURE/MONITORING.md) — Infrastructure-level monitoring
- [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) — Middleware stack order
- [API_DESIGN.md](API_DESIGN.md) — Request ID correlation
