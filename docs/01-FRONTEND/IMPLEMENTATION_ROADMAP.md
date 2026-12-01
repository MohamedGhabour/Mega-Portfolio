# Frontend Implementation Roadmap

Ordered build plan for Phase 1 (foundation) and Phase 2 (UI implementation).

---

## Phase 1 — Frontend Foundation

Objective: A working Next.js skeleton with routing, auth, i18n, and CI. No visual design.

### Step 1.1: Monorepo Initialization

```bash
mkdir Mega-Portfolio && cd Mega-Portfolio
pnpm init
# Create pnpm-workspace.yaml
mkdir -p apps/web apps/admin packages/types packages/utils
```

**Acceptance criteria:**
- `pnpm install` succeeds from root
- Workspace references resolve correctly

### Step 1.2: Next.js Project

```bash
cd apps/web
pnpm dlx create-next-app@latest . --typescript --tailwind --app --src-dir --no-git --import-alias '@/*'
```

**Acceptance criteria:**
- `pnpm dev` starts the dev server
- `pnpm build` succeeds with zero TypeScript errors

### Step 1.3: TypeScript Strict Configuration

```json
// apps/web/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  }
}
```

**Acceptance criteria:**
- `pnpm typecheck` passes with zero errors

### Step 1.4: Tailwind CSS v4 Configuration

Replace the default `globals.css` with the `@theme` block from [DESIGN_SYSTEM_CONTRACT.md](DESIGN_SYSTEM_CONTRACT.md). Tokens are placeholder values — the design brief fills them in Phase 2.

**Acceptance criteria:**
- Tailwind utility classes apply correctly in development
- No PostCSS errors

### Step 1.5: ESLint and Prettier

```bash
pnpm add -D eslint-config-next @typescript-eslint/eslint-plugin eslint-plugin-jsx-a11y prettier
```

```json
// .eslintrc.json
{
  "extends": ["next/core-web-vitals", "plugin:jsx-a11y/recommended"]
}
```

**Acceptance criteria:**
- `pnpm lint` passes with zero errors

### Step 1.6: next-intl Setup

Follow [INTERNATIONALIZATION.md](INTERNATIONALIZATION.md).

Create:
- `src/lib/i18n/request.ts`
- `src/lib/i18n/navigation.ts`
- `middleware.ts`
- `messages/en.json` (all namespaces, placeholder values)
- `messages/ar.json` (all namespaces, placeholder values)
- `app/[locale]/layout.tsx` with `lang` and `dir`

**Acceptance criteria:**
- `/en` and `/ar` both render without errors
- `dir="rtl"` appears on `<html>` for `/ar`

### Step 1.7: Auth.js v5 Setup

Follow [AUTHENTICATION_INTEGRATION.md](AUTHENTICATION_INTEGRATION.md).

Create:
- `src/lib/auth/config.ts`
- `app/api/auth/[...nextauth]/route.ts`
- `src/types/next-auth.d.ts`

Configure Google provider (requires Google Cloud credentials from owner).

**Acceptance criteria:**
- `/api/auth/signin/google` initiates OAuth redirect
- Session cookie is set after successful sign-in

### Step 1.8: Base Route Structure

Create all route files from [ROUTING_AND_NAVIGATION.md](ROUTING_AND_NAVIGATION.md):
- All `page.tsx` files (empty — just export a placeholder)
- `error.tsx`, `not-found.tsx`, `loading.tsx` for locale
- `global-error.tsx`

**Acceptance criteria:**
- All routes resolve without 404
- Error boundaries catch thrown errors

### Step 1.9: Sitemap and robots.txt

Implement `app/sitemap.ts` and `app/robots.ts`.

**Acceptance criteria:**
- `/sitemap.xml` returns valid XML
- `/robots.txt` excludes `/api/` and `/account/`

### Step 1.10: CI Pipeline

Create `.github/workflows/ci.yml`:

```yaml
name: CI
on: [push, pull_request]
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      - run: pnpm install
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build
```

**Acceptance criteria:**
- CI passes on push to main

### Step 1.11: Vitest and Playwright Setup

Follow [TESTING_STRATEGY.md](TESTING_STRATEGY.md).

**Acceptance criteria:**
- `pnpm test` runs and passes (even with no test files yet)
- `pnpm playwright test` runs (even with no test files yet)

---

## Phase 2 — UI Implementation

**Prerequisite:** Owner provides UI/UX brief per section.

### Step 2.1: Design Token Implementation

Fill in the `@theme` block in `tailwind.css` with actual values from the design brief.

**Acceptance criteria:**
- All semantic color tokens have values
- Font families are configured via `next/font`

### Step 2.2: Base Components (packages)

Build `components/ui/` primitives: Button, Input, Label, Dialog, Select, Tabs, Badge.

**Acceptance criteria:**
- All components pass axe-core accessibility tests
- All components are keyboard navigable

### Step 2.3: Layout Components

Build Header, Footer, LocaleSwitcher, ThemeToggle, SkipLink.

**Acceptance criteria:**
- Header and Footer render correctly in EN and AR
- LocaleSwitcher navigates between `/en` and `/ar` correctly
- Skip link is visible on keyboard focus

### Step 2.4: Home Page

Implement all home page sections per design brief.

**Acceptance criteria:**
- Renders in both locales
- Core Web Vitals pass (LCP < 2.5s)
- axe-core: zero violations

### Step 2.5: Projects Pages

Implement project listing and detail pages.

**Acceptance criteria:**
- `generateStaticParams` generates slugs from backend
- Project detail renders rich text content safely
- OG image generated per project

### Step 2.6: Blog Pages

Implement blog listing and post detail pages.

**Acceptance criteria:**
- ISR revalidation works (new post appears within 60 seconds)
- Code blocks render with syntax highlighting
- Article JSON-LD present

### Step 2.7: Skills, Experience, Services Pages

Implement remaining content pages.

**Acceptance criteria:**
- All pages render in EN and AR
- All accessibility checks pass

### Step 2.8: Contact Page

Implement contact form with validation and submission.

**Acceptance criteria:**
- Form validation works client-side
- Successful submission shows confirmation message
- Rate limit error (429) shows appropriate message

### Step 2.9: Booking Page

Implement the full booking wizard per [BOOKING_INTEGRATION.md](BOOKING_INTEGRATION.md).

**Acceptance criteria:**
- Slot conflict (409) resets the wizard to slot selection
- Timezone is detected and displayed correctly
- Confirmation email reference appears on success

### Step 2.10: Account Page

Implement the authenticated visitor account page.

**Acceptance criteria:**
- Unauthenticated access redirects to home
- Booking history displays correctly

### Step 2.11: Accessibility Audit

Run full WCAG 2.1 AA check on all pages.

**Acceptance criteria:**
- axe-core: zero violations on all pages
- Keyboard-only navigation works on all pages
- Screen reader test: NVDA/VoiceOver navigates primary flows

### Step 2.12: Performance Optimization

Measure and tune until targets are met.

**Acceptance criteria:**
- Lighthouse performance ≥ 90 on all pages
- LCP < 2.5s, INP < 200ms, CLS < 0.1

---

## Related Documents

- [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md)
- [docs/01-FRONTEND/TESTING_STRATEGY.md](TESTING_STRATEGY.md)
- [docs/04-INFRASTRUCTURE/CI_CD.md](../04-INFRASTRUCTURE/CI_CD.md)
