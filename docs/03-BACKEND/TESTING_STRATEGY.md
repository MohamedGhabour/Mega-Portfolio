# Backend Testing Strategy

---

## Testing Stack

| Tool | Purpose |
|------|---------|
| **Jest** | Test runner and assertion library |
| **Supertest** | HTTP integration tests (without a real server) |
| **mongodb-memory-server** | In-memory MongoDB for integration tests |
| **jest.mock** | Mocking external services (Resend, R2, Google) |

---

## Test Types

### Unit Tests

Test individual functions in isolation. Primarily: service-layer business logic, utility functions, validators.

```typescript
// modules/projects/projects.service.test.ts
describe('generateSlug', () => {
  it('converts spaces to hyphens', () => {
    expect(generateSlug('My Project')).toBe('my-project')
  })

  it('removes special characters', () => {
    expect(generateSlug('React & Node.js!')).toBe('react-node-js')
  })
})
```

### Integration Tests

Test full request/response cycles through the Express app. Each test suite gets its own in-memory MongoDB instance.

```typescript
// modules/projects/projects.integration.test.ts
import request from 'supertest'
import { createApp } from '../../app'
import { connectTestDatabase, closeTestDatabase } from '../../../test/db'

let app: Express

beforeAll(async () => {
  await connectTestDatabase()
  app = createApp()
})

afterAll(async () => {
  await closeTestDatabase()
})

afterEach(async () => {
  await ProjectModel.deleteMany({})
})

describe('GET /api/v1/projects', () => {
  it('returns empty list when no projects', async () => {
    const res = await request(app).get('/api/v1/projects')
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual([])
  })

  it('returns only published projects for public endpoint', async () => {
    await ProjectModel.create([
      { ...projectFixture(), status: 'published' },
      { ...projectFixture(), status: 'draft' },
    ])

    const res = await request(app).get('/api/v1/projects')
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(1)
  })
})
```

### Auth Integration Tests

```typescript
describe('POST /api/v1/projects (requires admin)', () => {
  it('returns 401 without token', async () => {
    const res = await request(app).post('/api/v1/projects').send(validProjectPayload)
    expect(res.status).toBe(401)
  })

  it('returns 403 for editor role on super_admin endpoint', async () => {
    const editorToken = signTestToken({ role: 'editor' })
    const res = await request(app)
      .delete('/api/v1/projects/some-id')
      .set('Authorization', `Bearer ${editorToken}`)
    expect(res.status).toBe(403)
  })

  it('creates project with valid admin token', async () => {
    const adminToken = signTestToken({ role: 'super_admin' })
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validProjectPayload)
    expect(res.status).toBe(201)
    expect(res.body.data.slug).toBe('my-project')
  })
})
```

---

## Test Database Setup

```typescript
// test/db.ts
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'

let mongoServer: MongoMemoryServer

export async function connectTestDatabase(): Promise<void> {
  mongoServer = await MongoMemoryServer.create()
  await mongoose.connect(mongoServer.getUri())
}

export async function closeTestDatabase(): Promise<void> {
  await mongoose.disconnect()
  await mongoServer.stop()
}
```

---

## Mocking External Services

External services are always mocked in tests:

```typescript
// tests use jest.mock at the module level

jest.mock('../infrastructure/email', () => ({
  sendEmail: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('../infrastructure/storage/r2.client', () => ({
  r2Client: { send: jest.fn() },
  R2_BUCKET: 'test-bucket',
}))
```

**Rule:** No test should make real HTTP calls to external services. This prevents flaky tests and accidental data modification.

---

## Test File Conventions

| File | Purpose |
|------|---------|
| `*.service.test.ts` | Unit tests for service functions |
| `*.integration.test.ts` | Integration tests via Supertest |
| `test/fixtures/*.ts` | Reusable test data factories |
| `test/helpers/*.ts` | Shared test utilities (signTestToken, etc.) |

---

## Coverage Targets

| Coverage type | Target |
|---------------|--------|
| Statements | ≥ 80% |
| Branches | ≥ 75% |
| Functions | ≥ 80% |
| Lines | ≥ 80% |

**Priority areas for 100% coverage:**
- Authentication middleware (`requireAuth`, `requireRole`)
- Rate limiter configuration
- Input validation schemas
- Presigned URL generation and confirmation

---

## Jest Configuration

```json
// jest.config.json
{
  "preset": "ts-jest",
  "testEnvironment": "node",
  "coverageDirectory": "coverage",
  "collectCoverageFrom": ["src/**/*.ts", "!src/**/*.d.ts", "!src/index.ts"],
  "coverageThresholds": {
    "global": { "statements": 80, "branches": 75, "functions": 80, "lines": 80 }
  },
  "testMatch": ["**/*.test.ts"],
  "setupFilesAfterFramework": ["./test/setup.ts"]
}
```

---

## Related Documents

- [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) — Module structure
- [AUTHENTICATION_MODULE.md](AUTHENTICATION_MODULE.md) — Auth middleware to test
