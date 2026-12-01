# Project Principles

These principles govern every architectural decision, implementation choice, and trade-off made throughout the life of this platform. When two options seem equally valid, these principles provide the tiebreaker.

---

## Engineering Principles

### 1. Simplicity First

> The best code is code that doesn't exist. The best architecture is the one you can explain in five minutes.

- Prefer the simplest solution that satisfies the requirement
- Avoid premature abstractions — wait for the third repetition before extracting
- Reject technologies that do not provide measurable value over simpler alternatives
- Three clear lines are better than one clever line

**Applied example:** Use React Server Components for data fetching over adding a client-side state management library.

### 2. Security by Default

> Security is not a feature added at the end. It is a constraint built into every decision.

- Apply OWASP Top 10 mitigations from day one, not as a final polish pass
- Treat all external input as hostile until validated
- Use the principle of least privilege in every access control decision
- Never commit secrets; use environment variables exclusively
- Prefer established, well-audited libraries over custom implementations for auth and crypto

**Applied example:** Admin authentication uses email + password + TOTP MFA. Google OAuth is not used for admin because it creates an external dependency on Google account security.

### 3. Maintainability Over Cleverness

> Code is read far more often than it is written.

- Explicit over implicit
- Consistent naming conventions enforced by tooling (ESLint, TypeScript strict mode)
- Co-locate files with the code they serve
- Write code that a developer joining the project tomorrow can understand without asking
- Document the *why*, not the *what*

**Applied example:** Feature-scoped component folders (`features/projects/`) rather than type-scoped folders (`components/cards/`).

### 4. Performance as a Product Requirement

> A slow portfolio is an argument against hiring the developer who built it.

- Core Web Vitals targets are non-negotiable acceptance criteria
- Image optimization is applied universally via `next/image`
- Fonts are loaded via `next/font` with display: swap
- Third-party scripts are loaded with `strategy="lazyOnload"` unless critical
- Bundle size is monitored per deploy

**Applied example:** Portfolio project pages are statically generated (SSG) at build time — not fetched client-side — so they load instantly even on slow connections.

### 5. Accessibility is Not Optional

> If the platform is inaccessible to some users, it is broken for those users.

- Target WCAG 2.1 Level AA compliance throughout
- Semantic HTML is the foundation — ARIA supplements, it does not replace
- All interactive elements are keyboard navigable
- Color is never the sole means of conveying information
- Test with screen readers (NVDA/VoiceOver) before marking features complete

### 6. Internationalization from the Start

> Retrofitting i18n into an existing codebase is expensive. Building it in from the start costs almost nothing.

- All user-visible strings live in translation files — never hardcoded
- RTL layout is supported from day one (Arabic)
- Date, time, and number formatting respects locale
- Routes are locale-prefixed: `/en/projects`, `/ar/projects`

### 7. Extensibility Without Over-Engineering

> Design for the second version, not the tenth.

- Build clear module boundaries that allow future extraction if the monolith needs to split
- API contracts are versioned from day one (`/api/v1/`)
- Database schemas include fields needed for the near future (1-2 phases), not fields for hypothetical requirements
- Avoid premature microservices — a modular monolith is the right starting point for a solo developer

---

## Decision-Making Principles

When evaluating architectural options, apply these criteria in order:

1. **Does it satisfy the actual requirement?** Not the hypothetical future requirement.
2. **Is it the simplest option that satisfies the requirement?**
3. **Is it secure by default?**
4. **Can a solo developer maintain it?**
5. **Is it well-documented and actively maintained?**
6. **Does it introduce unnecessary lock-in?**

If two options score equally, prefer the option with the smaller dependency footprint.

---

## What This Platform Is NOT

| It is not | Because |
|-----------|---------|
| A microservices system | Unnecessary complexity for a solo developer's portfolio |
| A multi-tenant SaaS product | Single owner, single domain |
| A real-time collaboration tool | No use case requires it |
| A payment processing platform | No e-commerce requirements |
| A mobile native app | Responsive web is sufficient |
| A bleeding-edge experiment | Stability and maintainability take priority over novelty |

---

## Governance Rules

1. **No undocumented architectural decisions.** All significant decisions use Architecture Decision Records (ADRs) in `decisions/`.
2. **No implementation begins without documentation approval.** Phase 0 must be signed off before Phase 1 starts.
3. **No secrets in source control.** Environment variables only.
4. **No production changes without a tested build.** CI quality gates must pass.
5. **No dependency added without a written justification.** New dependencies are evaluated against the simplicity and security principles.
