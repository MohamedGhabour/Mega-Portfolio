# Architecture Overview

## System Architecture

Mega Portfolio consists of three independently deployable application boundaries, backed by shared infrastructure services.

```mermaid
graph TD
    subgraph Visitors
        V[Public Visitor]
        A[Authenticated Visitor]
        O[Mohamed Ghabour - Owner]
    end

    subgraph Applications
        FE[Frontend\nNext.js 15\nPort 3000]
        AP[Admin Panel\nReact SPA\nPort 3001]
        BE[Backend API\nNode.js / Express\nPort 4000]
    end

    subgraph Infrastructure
        MG[(MongoDB\nPort 27017)]
        R2[Cloudflare R2\nObject Storage]
        CF[Cloudflare CDN\nDNS Proxy]
        NX[Nginx\nReverse Proxy\nPort 443]
    end

    subgraph External
        GG[Google OAuth]
        GH[GitHub API]
        EM[Email Provider]
        CA[Google Calendar]
    end

    V --> CF
    A --> CF
    O --> CF
    CF --> NX
    NX --> FE
    NX --> AP
    NX --> BE
    FE --> BE
    AP --> BE
    BE --> MG
    BE --> R2
    BE --> GG
    BE --> GH
    BE --> EM
    BE --> CA
```

---

## Three Application Boundaries

### 1. Frontend (Next.js 15)

**Responsibility:** Public-facing website served to all visitors.

- Rendered using a mix of SSG (static pages), ISR (blog), and SSR (dynamic queries)
- Server Components handle data fetching; Client Components handle interactivity
- Communicates with the Backend via HTTP REST API (never touches the database directly)
- Auth state managed via Auth.js v5 session cookies
- Domain: `https://mohamed-ghabour.info`

### 2. Admin Panel (React SPA)

**Responsibility:** Private content management interface for the owner only.

- Completely separate deployment from the public frontend
- SPA served from `https://admin.mohamed-ghabour.info` (or a subdomain)
- Authenticated via email + password + TOTP MFA through the Backend
- Communicates with the Backend via authenticated REST API
- Never accesses MongoDB directly

### 3. Backend API (Node.js / Express / TypeScript)

**Responsibility:** All business logic, data persistence, and external integrations.

- Modular monolith with clear feature boundaries
- REST API versioned at `/api/v1/`
- Handles authentication for both visitors (Google OAuth) and admin (credentials + MFA)
- Manages file uploads to Cloudflare R2 via presigned URLs
- All external API calls (GitHub, Google, email) originate here

---

## Deployment Topology

```mermaid
graph TD
    CF[Cloudflare DNS + CDN + WAF]
    VL[Vercel\nFrontend + Admin Panel]
    RL[Railway\nBackend + MongoDB]
    R2[Cloudflare R2\nObject Storage]

    CF -->|mohamed-ghabour.info| VL
    CF -->|admin.mohamed-ghabour.info| VL
    CF -->|api.mohamed-ghabour.info| RL
    CF -->|cdn.mohamed-ghabour.info| R2
    VL -->|HTTPS| RL
    RL --> R2
```

| Service | Platform | Notes |
|---------|----------|-------|
| Frontend (Next.js) | Vercel | Auto-deploys on push to `main` |
| Admin Panel (Vite SPA) | Vercel | Separate Vercel project, same repo |
| Backend (Node.js) | Railway | Auto-deploys on push to `main` |
| MongoDB | Railway | Private network — not publicly reachable |
| Media storage | Cloudflare R2 | Zero-egress CDN delivery |
| DNS / CDN / WAF | Cloudflare | Proxies all subdomains |
| Domain registration | Hostinger | Nameservers delegated to Cloudflare |

No VPS, no Docker Compose, no Nginx to manage in production.

---

## Data Flow Overview

### Public Page Request (SSG)
```
Visitor → Cloudflare CDN → (cached HTML served directly)
```

### Dynamic API Request
```
Client → Nginx → Backend → MongoDB → Response
```

### Admin Content Update
```
Admin Panel → Nginx → Backend (authenticated) → MongoDB → Cloudflare R2 (if media)
```

### File Upload
```
Admin Panel → Backend (validation) → Presigned URL → R2 (direct upload)
```

---

## Security Boundaries

| Boundary | Protection |
|----------|-----------|
| Public internet → Nginx | Cloudflare DDoS protection, TLS 1.3 |
| Nginx → Frontend | Internal Docker network only |
| Nginx → Admin Panel | Internal Docker network, IP allowlist optional |
| Nginx → Backend | Internal Docker network only |
| Backend → MongoDB | Docker network, no public port binding |
| Admin Panel → Backend | JWT authentication, MFA required |
| Visitor → Backend | Rate limiting, CORS allowlist |

---

## Related Documents

- [TECHNOLOGY_DECISIONS.md](TECHNOLOGY_DECISIONS.md) — Why each technology was chosen
- [architecture/CONTAINER_ARCHITECTURE.md](architecture/CONTAINER_ARCHITECTURE.md) — Detailed container diagram
- [architecture/DEPLOYMENT_ARCHITECTURE.md](architecture/DEPLOYMENT_ARCHITECTURE.md) — Infrastructure specification
- [docs/01-FRONTEND/FRONTEND_ARCHITECTURE.md](docs/01-FRONTEND/FRONTEND_ARCHITECTURE.md) — Frontend internals
- [docs/03-BACKEND/BACKEND_ARCHITECTURE.md](docs/03-BACKEND/BACKEND_ARCHITECTURE.md) — Backend internals
