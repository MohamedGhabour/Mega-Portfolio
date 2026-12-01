# ADR-008: Tailwind CSS v4

**Status:** Accepted  
**Date:** 2026-12-01

---

## Context

The portfolio website needs a styling solution that:
- Supports both LTR (English) and RTL (Arabic) layouts
- Enables a consistent design system with tokens (colors, spacing, typography)
- Works well with React Server Components (no runtime CSS-in-JS)
- Produces a small CSS bundle in production

Options considered:
1. **Tailwind CSS v4** — utility-first, CSS-first configuration
2. **Tailwind CSS v3** — the stable, widely-adopted version
3. **CSS Modules** — scoped CSS per component
4. **Styled-components / Emotion** — CSS-in-JS
5. **Panda CSS** — zero-runtime CSS-in-JS with Tailwind-like utilities

---

## Decision

Use **Tailwind CSS v4** with the CSS-first `@theme` configuration.

---

## Rationale

**Against v3:**
- v4 is the future of Tailwind and will be the stable release soon
- v4's CSS-first configuration (`@theme` block in CSS) is simpler than `tailwind.config.js`
- v4 has a smaller default bundle size
- v4 uses Lightning CSS under the hood — faster builds, native CSS nesting, automatic vendor prefixes
- v4 removes the need for PostCSS configuration in many cases
- Starting on v4 avoids a later migration

**Key differences v3 → v4:**
- Configuration moves from `tailwind.config.js` to `@theme {}` block in `globals.css`
- `@tailwind base/components/utilities` → `@import "tailwindcss"`
- Arbitrary values syntax is slightly different
- Some plugins have v4-compatible versions (typography plugin → `@tailwindcss/typography`)

**Against CSS Modules:**
- No utility-first composition — custom class names for every variant
- No design token system out of the box
- Verbose for responsive/state variants

**Against CSS-in-JS (Styled-components, Emotion):**
- Not compatible with React Server Components (requires runtime)
- Larger JavaScript bundle
- Cannot be tree-shaken at build time

**Against Panda CSS:**
- Smaller community, less tooling
- More complex setup for the design system patterns needed

**RTL support:**

Tailwind v4 includes logical property utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) which map to CSS logical properties and automatically adapt to RTL/LTR based on the `dir` attribute. This is the correct approach for EN/AR layouts.

---

## Consequences

- Cannot use `tailwind.config.js` for theme configuration — all tokens go in `globals.css` `@theme {}`
- The team must learn the CSS-first configuration syntax (small learning curve)
- Some third-party Tailwind plugins may not have v4-compatible versions yet — check before adding
- The `@tailwindcss/vite` plugin is used for the admin panel (Vite); `@tailwindcss/postcss` for Next.js
- IDE IntelliSense works with the official VS Code extension (supports v4)
