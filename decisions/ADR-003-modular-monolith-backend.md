# ADR-003: Modular Monolith Backend

**Status:** Accepted  
**Date:** 2026-12-01

---

## Context

The backend serves both the public portfolio website and the admin panel. It needs to handle content management, booking, contact, media upload, and authentication. Options range from a simple single-file Express app to a full microservices architecture.

Options considered:
1. **Monolithic Express app** — all logic in one flat structure
2. **Modular monolith** — single deployable, organized into domain modules
3. **Microservices** — separate services for auth, content, bookings, media
4. **BaaS (Supabase, Firebase)** — backend-as-a-service

---

## Decision

Use a **modular monolith**: a single Node.js + Express + TypeScript application, organized into domain modules with clear internal boundaries.

---

## Rationale

**Against a flat monolith:**
- No structure means every feature gets mixed with every other feature
- Difficult to find, test, or reason about a specific domain
- No natural place to enforce boundaries

**Against microservices:**
- A personal portfolio does not have the traffic or team size that justifies microservices
- Microservices add significant operational overhead: service discovery, inter-service auth, distributed tracing, multiple CI pipelines
- For a one-person project, the deployment cost (multiple containers, multiple databases) is not justified

**Against BaaS:**
- Supabase and Firebase lock the owner into a specific vendor
- The multilingual schema (localizedString) and custom RBAC don't map cleanly to BaaS row-level security
- BaaS costs scale with usage in ways that are unpredictable for a portfolio that might go viral

**Modular monolith provides:**
- Single deployment unit — one Docker container, one CI pipeline
- Domain isolation — each module has its own router, controller, service, model, and tests
- Clear upgrade path — if a module grows to need its own service, it can be extracted without touching other modules
- Familiar Express patterns, well-documented, easy to debug
- Shared infrastructure (database connection, logger, middleware) without network overhead

---

## Consequences

- All modules share a single database connection and process
- A crash in one module can affect all modules (mitigated by error handling)
- If the booking module eventually needs real-time updates, it would require extracting it or adding WebSocket support to the monolith
- Module boundaries are enforced by convention, not by compilation or network
