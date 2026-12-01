# Accessibility

Target: **WCAG 2.1 Level AA** compliance on all public pages.

---

## Semantic HTML Requirements

Semantic HTML is the foundation. ARIA supplements semantics; it does not replace them.

| Element | Correct Usage |
|---------|--------------|
| `<main>` | One per page, wraps primary content |
| `<nav>` | Navigation landmarks with `aria-label` |
| `<header>` | Site header (landmark) |
| `<footer>` | Site footer (landmark) |
| `<article>` | Self-contained content (blog posts, project cards) |
| `<section>` | Thematic grouping — always requires a heading |
| `<aside>` | Supplementary content |
| `<h1>`–`<h6>` | Hierarchical, never skipped (h1 → h3, not h1 → h3) |
| `<button>` | Interactive elements that perform actions (not `<div onClick>`) |
| `<a>` | Navigation between pages (not `<div onClick>`) |
| `<ul>` / `<ol>` | Lists — project grids, skill lists, navigation |
| `<figure>` / `<figcaption>` | Images with captions |
| `<time>` | Dates with `datetime` attribute |

---

## ARIA Usage Guidelines

### When to Use ARIA

Use ARIA only when semantic HTML cannot convey the required role, state, or property.

```tsx
// WRONG: div with ARIA instead of button
<div role="button" onClick={handleClick} aria-label="Close">×</div>

// CORRECT: use the actual button element
<button onClick={handleClick} aria-label="Close dialog">×</button>
```

### Required ARIA Attributes by Component

| Component | Required ARIA |
|-----------|--------------|
| Dialog/Modal | `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to dialog title |
| Menu/Dropdown | `role="menu"` on container, `role="menuitem"` on items |
| Tabs | `role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected`, `aria-controls` |
| Toggle button | `aria-pressed="true/false"` |
| Expandable | `aria-expanded="true/false"` on the trigger |
| Icon-only button | `aria-label` describing the action |
| Form error | `aria-describedby` linking input to error message |
| Loading state | `aria-busy="true"` on the container being updated |
| Alert/notification | `role="alert"` for assertive or `role="status"` for polite announcements |
| Progress | `role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax` |

---

## Keyboard Navigation Requirements

All interactive elements must be keyboard accessible.

| Interaction | Key |
|-------------|-----|
| Move focus | Tab (forward), Shift+Tab (backward) |
| Activate button | Enter or Space |
| Follow link | Enter |
| Close dialog/menu | Escape |
| Navigate menu items | Arrow keys |
| Navigate tabs | Arrow keys (with automatic activation) |
| Select in listbox | Arrow keys + Enter |

**Rule:** Never use `tabIndex` values greater than 0. Use `tabIndex={0}` only to add an element to the tab order. Use `tabIndex={-1}` to make elements focusable programmatically but not by Tab.

---

## Focus Management

### Skip Links

The first focusable element on every page must be a skip-to-main-content link:

```tsx
// components/layout/skip-link.tsx
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-accent focus:text-white focus:rounded"
    >
      Skip to main content
    </a>
  )
}
```

```tsx
// app/[locale]/layout.tsx
<body>
  <SkipLink />
  <Header />
  <main id="main-content" tabIndex={-1}>  {/* tabIndex={-1} allows programmatic focus */}
    {children}
  </main>
  <Footer />
</body>
```

### Focus Trap in Modals

Dialogs must trap focus while open. Radix UI's Dialog component handles this automatically. When implementing custom overlays, use `focus-trap-react` or the `inert` attribute on background elements.

### Return Focus After Dialog Close

When a dialog closes, focus must return to the element that opened it. Radix UI handles this automatically.

---

## Color Contrast Requirements

| Text Type | Minimum Ratio | Target |
|-----------|--------------|--------|
| Normal text (< 18px) | 4.5:1 | 7:1 |
| Large text (≥ 18px or ≥ 14px bold) | 3:1 | 4.5:1 |
| UI components and graphics | 3:1 | 4.5:1 |

**Verification:** Use the [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) when selecting colors from the design brief.

**Rule:** Color must never be the sole means of conveying information. Example: form errors must include both a red color AND an error icon AND error text — not just a red border.

---

## Image Accessibility

```tsx
// Informative image — describes the image content
<Image src={project.coverImageUrl} alt={`Screenshot of ${project.title.en}`} ... />

// Decorative image — empty alt
<Image src="/pattern-bg.png" alt="" ... />

// Image with complex information — reference a description
<Image src="/architecture-diagram.png" alt="System architecture" aria-describedby="arch-desc" />
<p id="arch-desc">The system consists of three tiers: frontend, backend, and database...</p>
```

---

## Focus Indicators

Focus indicators must be visible and consistent. The default browser outline is insufficient for some browsers.

```css
/* Global focus styles in tailwind.css */
:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
  border-radius: var(--radius-sm);
}

/* Remove focus ring for mouse clicks (only show for keyboard) */
:focus:not(:focus-visible) {
  outline: none;
}
```

---

## Motion Preferences

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Always check for this preference before triggering scroll animations, parallax effects, or auto-playing content.

---

## Testing Tools and Process

### Automated Testing

| Tool | Purpose | When |
|------|---------|------|
| `@axe-core/playwright` | Automated WCAG scan | Every Playwright E2E run |
| Lighthouse | Accessibility score | Every CI build |
| `eslint-plugin-jsx-a11y` | Lint accessibility errors | Pre-commit |

### Playwright Accessibility Check

```typescript
// tests/a11y.spec.ts
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('home page has no accessibility violations', async ({ page }) => {
  await page.goto('/en')
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})
```

Add this test for every public page.

### Manual Testing

Before marking a feature complete:
1. Navigate the entire feature using only the keyboard
2. Test with Windows Narrator or NVDA (Windows) or VoiceOver (macOS)
3. Verify color contrast with browser DevTools
4. Test with Windows High Contrast mode

---

## Related Documents

- [DESIGN_SYSTEM_CONTRACT.md](DESIGN_SYSTEM_CONTRACT.md) — Component accessibility contracts
- [TESTING_STRATEGY.md](TESTING_STRATEGY.md) — Playwright and axe-core setup
