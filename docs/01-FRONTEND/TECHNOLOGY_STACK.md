# Frontend Technology Stack

Deep dive on each technology, version rationale, and configuration requirements.

---

## Next.js 15 (App Router)

**Version:** 15.x  
**Reason:** See [TECHNOLOGY_DECISIONS.md](../../TECHNOLOGY_DECISIONS.md)

### Key Features Used

| Feature | Usage |
|---------|-------|
| App Router | Primary routing system |
| React Server Components | Data fetching on public pages |
| `generateStaticParams` | Pre-render project/blog slugs at build |
| `generateMetadata` | SEO metadata per page |
| ISR (`revalidate`) | Blog post freshness |
| `next/image` | Optimized image delivery |
| `next/font` | Zero-layout-shift font loading |
| `next/og` | Open Graph image generation |
| Route Handlers | Revalidation API, Auth.js callback |
| Middleware | Locale detection, auth protection |

### Configuration Requirements

```typescript
// next.config.ts
import createNextIntlPlugin from 'next-intl/plugin'
import { withNextBundleAnalyzer } from '@next/bundle-analyzer'

const withNextIntl = createNextIntlPlugin('./src/lib/i18n/request.ts')
const withBundleAnalyzer = withNextBundleAnalyzer({ enabled: process.env.ANALYZE === 'true' })

export default withBundleAnalyzer(withNextIntl({
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: '*.r2.cloudflarestorage.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,  // from SECURITY_REQUIREMENTS.md
      },
    ]
  },
  experimental: {
    typedRoutes: true,  // Type-safe Link href
  },
}))
```

---

## React 19

**Version:** 19.x (required by Next.js 15)

### Key Features Used

| Feature | Usage |
|---------|-------|
| Server Components | Public page data fetching |
| `Suspense` | Loading states for async Server Components |
| `use()` hook | Async data consumption in Server Components |
| Concurrent rendering | Streaming HTML |

---

## TypeScript 5+ (strict mode)

**Version:** 5.x

### Configuration

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "preserve",
    "incremental": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

---

## Tailwind CSS v4

**Version:** 4.x  
**Configuration:** CSS-first (no `tailwind.config.js`)

### Key Differences from v3

| v3 | v4 |
|----|----|
| `tailwind.config.js` | CSS `@theme` block |
| `@apply` with utilities | Compose with `@layer` |
| `extend.colors` | CSS custom properties |
| PostCSS plugin required | PostCSS plugin required (same) |

### Integration

```css
/* tailwind.css */
@import "tailwindcss";

@theme {
  /* design tokens here */
}
```

```typescript
// postcss.config.mjs
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
```

---

## Radix UI Primitives

**Version:** Latest stable per package

**Packages used:**
- `@radix-ui/react-dialog`
- `@radix-ui/react-dropdown-menu`
- `@radix-ui/react-select`
- `@radix-ui/react-tabs`
- `@radix-ui/react-tooltip`
- `@radix-ui/react-popover`
- `@radix-ui/react-checkbox`
- `@radix-ui/react-radio-group`
- `@radix-ui/react-slot` (for `asChild` pattern)

---

## Auth.js v5 (NextAuth)

**Version:** 5.x (beta/release)  
**Package:** `next-auth@beta` until v5 is stable, then `next-auth`

**Providers configured:** Google OAuth

---

## TanStack Query v5

**Version:** 5.x  
**Packages:** `@tanstack/react-query`, `@tanstack/react-query-devtools`

Used only in Client Components. Server Components use `fetch` directly.

---

## Zod v3

**Version:** 3.x  
**Usage:**
- Form validation via `@hookform/resolvers/zod`
- API response validation in `apiClient`
- Environment variable validation in `config/env.ts`

---

## React Hook Form v7

**Version:** 7.x  
**Packages:** `react-hook-form`, `@hookform/resolvers`

Used for all forms: contact, booking details, auth.

---

## next-intl

**Version:** Latest stable  
**Packages:** `next-intl`

---

## isomorphic-dompurify

**Version:** Latest stable  
**Usage:** Sanitizing rich text HTML before `dangerouslySetInnerHTML`

Required because `DOMPurify` requires a browser environment; `isomorphic-dompurify` provides a compatible API for both server and client.

---

## Development Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `vitest` | 1.x | Unit/component testing |
| `@vitest/coverage-v8` | 1.x | Coverage reports |
| `@testing-library/react` | 14.x | Component testing |
| `@testing-library/user-event` | 14.x | User interaction simulation |
| `@testing-library/jest-dom` | 6.x | Custom matchers |
| `jest-axe` | 8.x | Accessibility assertions |
| `@playwright/test` | 1.x | E2E testing |
| `@axe-core/playwright` | 4.x | Accessibility E2E |
| `@next/bundle-analyzer` | Latest | Bundle analysis |
| `eslint-plugin-jsx-a11y` | 6.x | Accessibility linting |
| `prettier` | 3.x | Code formatting |

---

## Related Documents

- [TECHNOLOGY_DECISIONS.md](../../TECHNOLOGY_DECISIONS.md) — Why these choices
- [APPLICATION_STRUCTURE.md](APPLICATION_STRUCTURE.md) — Directory layout
