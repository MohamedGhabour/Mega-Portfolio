# Frontend Domain

The public-facing Next.js 15 application served at `https://mohamed-ghabour.info`.

## Tech Stack

| Technology | Version | Role |
|------------|---------|------|
| Next.js | 15 (App Router) | Framework |
| React | 19 | UI library |
| TypeScript | 5+ (strict) | Language |
| Tailwind CSS | v4 | Styling |
| Radix UI | Latest | Accessible primitives |
| Auth.js | v5 | Authentication |
| TanStack Query | v5 | Client-side data fetching |
| Zod | v3 | Validation |
| React Hook Form | v7 | Form state |
| next-intl | Latest | Internationalization |

## Document Index

| Document | Purpose |
|----------|---------|
| [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) | App Router internals, rendering strategy decisions |
| [TECHNOLOGY_STACK.md](TECHNOLOGY_STACK.md) | Deep dive on each technology |
| [APPLICATION_STRUCTURE.md](APPLICATION_STRUCTURE.md) | Folder structure and file organization |
| [ROUTING_AND_NAVIGATION.md](ROUTING_AND_NAVIGATION.md) | Route definitions, locale prefixing |
| [COMPONENT_ARCHITECTURE.md](COMPONENT_ARCHITECTURE.md) | Component taxonomy and composition patterns |
| [DESIGN_SYSTEM_CONTRACT.md](DESIGN_SYSTEM_CONTRACT.md) | How design specs translate to code |
| [STATE_MANAGEMENT.md](STATE_MANAGEMENT.md) | State categories and when to use each |
| [DATA_FETCHING.md](DATA_FETCHING.md) | Fetching patterns per rendering strategy |
| [API_INTEGRATION.md](API_INTEGRATION.md) | API client architecture |
| [AUTHENTICATION_INTEGRATION.md](AUTHENTICATION_INTEGRATION.md) | Auth.js v5 integration |
| [GOOGLE_SIGN_IN.md](GOOGLE_SIGN_IN.md) | Google OAuth frontend flow |
| [BOOKING_INTEGRATION.md](BOOKING_INTEGRATION.md) | Booking widget architecture |
| [SOCIAL_INTEGRATIONS.md](SOCIAL_INTEGRATIONS.md) | Social platform display components |
| [INTERNATIONALIZATION.md](INTERNATIONALIZATION.md) | next-intl setup and conventions |
| [SEO_AND_METADATA.md](SEO_AND_METADATA.md) | Metadata API, structured data, sitemap |
| [ACCESSIBILITY.md](ACCESSIBILITY.md) | WCAG 2.1 AA requirements and testing |
| [PERFORMANCE.md](PERFORMANCE.md) | Core Web Vitals targets and optimization |
| [ERROR_HANDLING.md](ERROR_HANDLING.md) | Error boundaries and API error classification |
| [SECURITY_REQUIREMENTS.md](SECURITY_REQUIREMENTS.md) | Frontend security constraints |
| [TESTING_STRATEGY.md](TESTING_STRATEGY.md) | Vitest, RTL, Playwright strategy |
| [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md) | Ordered build plan for Phase 1 and 2 |

## Folder Structure Quick Reference

```
apps/web/
└── src/
    ├── app/[locale]/          # Route segments
    ├── components/            # Shared components
    ├── features/              # Feature-scoped components
    ├── lib/                   # API client, auth, CMS, i18n utilities
    ├── hooks/                 # Shared React hooks
    ├── types/                 # TypeScript type definitions
    ├── utils/                 # Pure utility functions
    ├── config/                # App-level configuration
    └── styles/                # Global styles
```

See [APPLICATION_STRUCTURE.md](APPLICATION_STRUCTURE.md) for the complete tree.
