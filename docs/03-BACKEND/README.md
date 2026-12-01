# Backend Domain

The Backend is the central API server for Mega Portfolio. It handles all business logic, data persistence, authentication, and external integrations.

**Base URL:** `https://api.mohamed-ghabour.info/api/v1`  
**Technology:** Node.js + Express + TypeScript  
**Architecture:** Modular monolith  
**Database:** MongoDB + Mongoose

---

## Fundamental Rules

1. **The backend is the only service that touches the database.** Neither the frontend nor the admin panel have database credentials or direct database connections.
2. **The backend is the only service that communicates with Cloudflare R2.** File upload URLs are generated here and expire in 15 minutes.
3. **All external API calls originate from the backend.** GitHub API, Google OAuth, email sending — all go through here.
4. **Every privileged endpoint verifies the JWT and role before executing.** No exceptions.

---

## Document Index

| Document | Purpose |
|----------|---------|
| [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) | Module structure, middleware stack |
| [API_DESIGN.md](API_DESIGN.md) | REST conventions, response format, pagination |
| [DATA_ARCHITECTURE.md](DATA_ARCHITECTURE.md) | MongoDB schema patterns, indexing |
| [AUTHENTICATION_MODULE.md](AUTHENTICATION_MODULE.md) | Visitor and admin auth flows |
| [MODULE_CONTRACTS.md](MODULE_CONTRACTS.md) | Complete API contracts for all modules |
| [SECURITY_CONTROLS.md](SECURITY_CONTROLS.md) | Input validation, rate limiting, audit logging |
| [MEDIA_AND_STORAGE.md](MEDIA_AND_STORAGE.md) | Presigned URL flow, R2 configuration |
| [INTEGRATIONS.md](INTEGRATIONS.md) | Google, GitHub, email, calendar |
| [LOGGING_AND_MONITORING.md](LOGGING_AND_MONITORING.md) | pino logger, health endpoint |
| [TESTING_STRATEGY.md](TESTING_STRATEGY.md) | Jest + Supertest patterns |
| [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) | .env.example with all variables |

---

## Technology Stack

| Technology | Version | Role |
|-----------|---------|------|
| Node.js | 20 LTS | Runtime |
| Express | 4.x | HTTP framework |
| TypeScript | 5.x (strict) | Language |
| MongoDB | 7.x | Database |
| Mongoose | 8.x | ODM |
| pino | 8.x | Structured logging |
| Zod | 3.x | Input validation |
| bcrypt | 5.x | Password hashing |
| jsonwebtoken | 9.x | JWT signing |
| otpauth | 9.x | TOTP generation/verification |
| Helmet | 7.x | Security headers |
| cors | 2.x | CORS middleware |
| express-rate-limit | 7.x | Rate limiting |
| multer | 1.x | Multipart file upload handling |
| @aws-sdk/client-s3 | 3.x | Cloudflare R2 (S3-compatible) |
| nodemailer / @resend/node | Latest | Email sending |
| migrate-mongo | 11.x | Database migrations |
| Jest | 29.x | Testing |
| Supertest | 6.x | HTTP integration testing |

---

## Folder Structure

```
apps/backend/
├── package.json
├── tsconfig.json
├── jest.config.ts
├── .env.example
├── src/
│   ├── server.ts               # Express app factory
│   ├── index.ts                # Entry point (listen)
│   ├── config/                 # Env validation, constants
│   ├── middleware/             # Global middleware
│   ├── modules/                # Feature modules
│   │   ├── auth/
│   │   ├── users/
│   │   ├── projects/
│   │   ├── blog/
│   │   ├── skills/
│   │   ├── experience/
│   │   ├── services/
│   │   ├── contact/
│   │   ├── bookings/
│   │   ├── media/
│   │   ├── settings/
│   │   ├── social/
│   │   └── audit/
│   ├── shared/                 # Shared utilities across modules
│   │   ├── errors/
│   │   ├── validators/
│   │   └── types/
│   └── infrastructure/        # DB connection, R2 client, email client
└── migrations/
```
