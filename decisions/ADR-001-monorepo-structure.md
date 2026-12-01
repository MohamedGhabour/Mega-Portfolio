# ADR-001: Monorepo with pnpm workspaces

**Status:** Accepted  
**Date:** 2026-12-01

---

## Context

The Mega Portfolio consists of three separate applications (portfolio website, admin panel, backend API) and two shared packages (types, utils). These applications share type definitions and utility code but are deployed independently.

Options considered:
1. **Three separate repositories** — each app in its own repo
2. **Monorepo with npm workspaces** — standard npm workspaces
3. **Monorepo with pnpm workspaces** — pnpm's workspace protocol
4. **Monorepo with Turborepo** — Turborepo on top of pnpm workspaces

---

## Decision

Use **pnpm workspaces** without Turborepo.

---

## Rationale

**Against separate repos:**
- Shared types (`packages/types`) would require publishing to npm or using git submodules — both are operational overhead for a single-owner project
- Coordinating breaking changes across repos adds friction
- Three separate CI pipelines for a one-person project

**Against npm workspaces:**
- pnpm is significantly faster due to its hard-link store
- pnpm's `workspace:*` protocol makes local package dependencies explicit and correct
- pnpm enforces strict dependency isolation (phantom dependency protection)

**Against Turborepo:**
- Turborepo adds real value at team scale (remote caching, task orchestration across many packages)
- For a three-app project with one developer, Turborepo's setup cost exceeds its benefit
- Can be added later if the project scales

**pnpm workspaces provides:**
- Single `pnpm install` for all packages
- Local package references via `workspace:*`
- Shared `packages/types` consumed by both frontend apps and the backend
- Fast installs with the content-addressable store

---

## Consequences

- All developers must use pnpm (enforced via `engines.packageManager` in package.json)
- CI runs `pnpm install` once at the monorepo root
- Each app has its own build script; there is no cross-app build orchestration in Phase 3
- If build times become a bottleneck, Turborepo can be added later without restructuring the workspace
