# Design System Contract

This document defines the technical contracts that all future UI/UX designs must respect. It does not prescribe colors, typefaces, or visual style — those are defined in separate design briefs. It defines **how design decisions are expressed in code**.

---

## Purpose

Future UI/UX work will be performed via separate design prompts. The design output must conform to the contracts defined here. This document is the bridge between "design as an image" and "design as an implementation".

---

## Design Token Integration (Tailwind v4)

Tailwind CSS v4 uses CSS-first configuration. All design tokens are defined as CSS custom properties in a `@theme` block inside the global CSS file.

```css
/* src/tailwind.css */
@import "tailwindcss";

@theme {
  /* ── Semantic color tokens ── */
  /* Replace values with actual brand colors from design brief */
  --color-background: /* from design */;
  --color-surface: /* from design */;
  --color-surface-elevated: /* from design */;
  --color-border: /* from design */;
  --color-text-primary: /* from design */;
  --color-text-secondary: /* from design */;
  --color-text-disabled: /* from design */;
  --color-accent: /* from design */;
  --color-accent-hover: /* from design */;
  --color-destructive: /* from design */;
  --color-success: /* from design */;
  --color-warning: /* from design */;

  /* ── Typography scale ── */
  --font-sans: /* from design brief — loaded via next/font */;
  --font-mono: /* from design brief — loaded via next/font */;
  --font-arabic: /* Arabic typeface — loaded via next/font */;

  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 1.875rem;
  --text-4xl: 2.25rem;
  --text-5xl: 3rem;

  /* ── Spacing ── */
  --spacing-section: 5rem;     /* between major page sections */
  --spacing-content: 2rem;     /* between content blocks */

  /* ── Border radius ── */
  --radius-sm: /* from design */;
  --radius-md: /* from design */;
  --radius-lg: /* from design */;
  --radius-full: 9999px;

  /* ── Shadow ── */
  --shadow-sm: /* from design */;
  --shadow-md: /* from design */;
  --shadow-lg: /* from design */;

  /* ── Z-index scale ── */
  --z-base: 0;
  --z-dropdown: 1000;
  --z-modal: 1100;
  --z-toast: 1200;
}
```

**Contract:** Semantic token names are fixed. The implementor fills in values from the design brief. Changing token names is a breaking change.

---

## Typography Configuration

Fonts are loaded via `next/font/google` or `next/font/local`. The variable CSS property is passed to Tailwind.

```typescript
// src/app/layout.tsx
import { Inter, Noto_Sans_Arabic } from 'next/font/google'

const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',   // matches @theme token
  display: 'swap',
})

const arabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  variable: '--font-arabic',
  display: 'swap',
})

export default function RootLayout({ children }) {
  return (
    <html>
      <body className={`${sans.variable} ${arabic.variable}`}>
        {children}
      </body>
    </html>
  )
}
```

**RTL typography rule:** Arabic content uses `font-arabic`. Apply via `[dir="rtl"] body { font-family: var(--font-arabic) }` in the global CSS.

---

## Responsive Breakpoints

Tailwind's default breakpoints are retained. These are the fixed contract points:

| Breakpoint | Min Width | Target Device |
|-----------|-----------|--------------|
| (default) | 0px | Mobile portrait |
| `sm:` | 640px | Mobile landscape |
| `md:` | 768px | Tablet |
| `lg:` | 1024px | Desktop |
| `xl:` | 1280px | Wide desktop |
| `2xl:` | 1536px | Ultra-wide |

**Design requirement:** Every page section must be designed at mobile (375px), tablet (768px), and desktop (1280px) breakpoints at minimum.

---

## Component Contracts

These are the minimum prop interfaces that design must account for. Visual design cannot remove or redefine these behaviors.

### Button

```typescript
interface ButtonContract {
  variant: 'primary' | 'secondary' | 'ghost' | 'danger'
  size: 'sm' | 'md' | 'lg'
  loading: boolean          // Shows loading indicator, disables interaction
  disabled: boolean         // Visually and functionally disabled
  fullWidth: boolean        // Spans container width (mobile forms)
  asChild: boolean          // Renders as child element (Radix pattern)
}
```

Required visual states: default, hover, active, focus-visible, disabled, loading.

### Input / Form Field

```typescript
interface InputContract {
  label: string             // Always visible (not placeholder-only)
  placeholder?: string
  error?: string            // Error message below field
  hint?: string             // Helper text below field
  required: boolean         // Marked with accessible indicator
  disabled: boolean
  rtl: boolean              // Text direction matches locale
}
```

### Link

All links must have a visible focus state. External links must have `target="_blank"` with `rel="noopener noreferrer"` and an accessible icon indicating external navigation.

### Image

All images must have an `alt` attribute. Decorative images use `alt=""`. See [ACCESSIBILITY.md](ACCESSIBILITY.md).

---

## Accessibility Requirements Per Component Type

| Component | Minimum Requirement |
|-----------|-------------------|
| Buttons | Focus ring visible, `aria-disabled` when disabled, `aria-busy` when loading |
| Form fields | Visible `<label>`, error messages via `aria-describedby` |
| Dialogs | Focus trapped, Escape closes, `aria-labelledby`, restored focus on close |
| Dropdowns | Keyboard navigable (Arrow keys), role="menu", role="menuitem" |
| Tabs | `role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected` |
| Images | Descriptive `alt` or `alt=""` for decorative |
| Navigation | `<nav aria-label="Main navigation">` |
| Skip links | Visible skip-to-content link before navigation |

---

## RTL/LTR Behavioral Requirements

### Layout Mirroring

The following must mirror in RTL mode:
- Flex row direction: `flex-row` becomes `flex-row-reverse`
- Text alignment: left-aligned text becomes right-aligned
- Padding/margin asymmetry: `pl-4` becomes `pr-4`
- Icon positions: icons that trail text must lead in RTL
- Navigation order: matches reading direction

**Tailwind RTL utilities:**

```css
/* Tailwind v4 — logical properties are preferred */
.element {
  padding-inline-start: 1rem;   /* left in LTR, right in RTL */
  margin-inline-end: 0.5rem;    /* right in LTR, left in RTL */
}
```

Use `ms-` (margin-start), `me-` (margin-end), `ps-` (padding-start), `pe-` (padding-end) Tailwind utilities instead of directional `ml-`, `mr-`, `pl-`, `pr-` wherever direction matters.

### What Must NOT Mirror

- Phone numbers (always LTR)
- URLs and code (always LTR)
- Logos (do not mirror)
- Brand names in English within Arabic text

---

## Animation and Motion Preferences

All animations must respect `prefers-reduced-motion`:

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

**Animation contracts:**
- Page transitions: fade-in only (no slide that could cause motion sickness)
- Loading skeletons: pulse animation (acceptable, non-vestibular)
- Hover effects: scale transforms no larger than `scale-105`
- Scroll animations: only opacity changes (no translate on scroll)

---

## Theme Architecture (Dark / Light Mode)

Theme is determined by the `prefers-color-scheme` media query as default, with user override stored in `localStorage`.

**Implementation via CSS custom properties:**

```css
/* Light mode (default) */
@theme {
  --color-background: #ffffff;
  --color-text-primary: #0f172a;
}

/* Dark mode override */
@media (prefers-color-scheme: dark) {
  @theme {
    --color-background: #0f172a;
    --color-text-primary: #f8fafc;
  }
}

/* User override via data attribute */
[data-theme="dark"] {
  --color-background: #0f172a;
  --color-text-primary: #f8fafc;
}
[data-theme="light"] {
  --color-background: #ffffff;
  --color-text-primary: #0f172a;
}
```

The `ThemeToggle` component sets `data-theme` on `<html>` and persists to `localStorage`.

**Contract:** All color usage must go through semantic tokens, never raw hex values in component styles. Direct hex values are only allowed inside the `@theme` block.

---

## Asset Management Pipeline

| Asset Type | Source | Delivery |
|-----------|--------|---------|
| SVG icons | Inline components (no sprite sheet) | Bundled |
| Raster images | Cloudflare R2 | Via `next/image` → Cloudflare CDN |
| Fonts | Google Fonts or local | Via `next/font` |
| Videos | Cloudflare R2 | `<video>` with `preload="none"` |
| Documents (CV) | Cloudflare R2 | Direct link |
| OG images | Generated at build via `next/og` | Static |

**`next/image` requirements:**
- Always specify `width` and `height` or use `fill` with a sized container
- Always provide `alt` text
- Use `priority` on above-the-fold hero images
- Use `sizes` prop for responsive images to avoid oversized downloads

```tsx
<Image
  src={project.coverImageUrl}
  alt={project.title}
  width={800}
  height={450}
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
/>
```

---

## Related Documents

- [COMPONENT_ARCHITECTURE.md](COMPONENT_ARCHITECTURE.md) — Component taxonomy
- [ACCESSIBILITY.md](ACCESSIBILITY.md) — WCAG 2.1 AA requirements
- [PERFORMANCE.md](PERFORMANCE.md) — Image and font optimization
- [INTERNATIONALIZATION.md](INTERNATIONALIZATION.md) — RTL layout details
