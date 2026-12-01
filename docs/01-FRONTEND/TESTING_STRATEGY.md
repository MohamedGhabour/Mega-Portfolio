# Testing Strategy (Frontend)

---

## Testing Pyramid

```
      /E2E\         Playwright — critical user flows
     /------\
    / Integration\  React Testing Library — component behavior
   /------------\
  /  Unit Tests  \  Vitest — utilities, hooks, schemas
 /________________\
```

---

## Vitest — Unit Tests

Target: utilities, pure functions, Zod schemas, custom hooks.

### Configuration

```typescript
// apps/web/vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
```

```typescript
// src/test/setup.ts
import '@testing-library/jest-dom'
```

### Test Examples

```typescript
// utils/format-date.test.ts
import { formatDate } from './format-date'

test('formats date in English', () => {
  expect(formatDate('2026-01-15', 'en')).toBe('15 Jan 2026')
})

test('formats date in Arabic', () => {
  expect(formatDate('2026-01-15', 'ar')).toMatch(/يناير/)
})
```

```typescript
// lib/api/client.test.ts
import { ApiError } from './client'

test('ApiError captures status and code', () => {
  const error = new ApiError(404, 'NOT_FOUND', 'Resource not found')
  expect(error.status).toBe(404)
  expect(error.code).toBe('NOT_FOUND')
  expect(error.message).toBe('Resource not found')
  expect(error instanceof Error).toBe(true)
})
```

---

## React Testing Library — Component Tests

Target: component behavior, accessibility, loading/error states.

### Configuration (included in Vitest setup above)

### Test Examples

```typescript
// features/contact/contact-form.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ContactForm } from './contact-form'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/query-client'

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

test('shows validation errors when submitting empty form', async () => {
  render(<ContactForm />, { wrapper })
  
  fireEvent.click(screen.getByRole('button', { name: /send/i }))
  
  await waitFor(() => {
    expect(screen.getByRole('alert', { name: /name/i })).toBeInTheDocument()
  })
})

test('submit button shows loading state during submission', async () => {
  // Mock the mutation
  render(<ContactForm />, { wrapper })
  const user = userEvent.setup()
  
  await user.type(screen.getByLabelText(/name/i), 'John Doe')
  await user.type(screen.getByLabelText(/email/i), 'john@example.com')
  await user.type(screen.getByLabelText(/subject/i), 'Hello')
  await user.type(screen.getByLabelText(/message/i), 'A test message that is long enough')
  
  await user.click(screen.getByRole('button', { name: /send/i }))
  
  expect(screen.getByRole('button', { name: /send/i })).toHaveAttribute('aria-busy', 'true')
})
```

### Accessibility Tests with axe

```typescript
// components/ui/button.test.tsx
import { render } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'
import { Button } from './button'

expect.extend(toHaveNoViolations)

test('Button has no accessibility violations', async () => {
  const { container } = render(<Button>Click me</Button>)
  const results = await axe(container)
  expect(results).toHaveNoViolations()
})

test('Button with loading state is accessible', async () => {
  const { container } = render(<Button loading>Submitting</Button>)
  const results = await axe(container)
  expect(results).toHaveNoViolations()
})
```

---

## Playwright — End-to-End Tests

Target: critical user flows on a running application.

### Configuration

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
})
```

### Critical Flow Tests

```typescript
// tests/e2e/home.spec.ts
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('Home page', () => {
  test('renders in English', async ({ page }) => {
    await page.goto('/en')
    await expect(page).toHaveTitle(/Mohamed Ghabour/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  })

  test('renders in Arabic with RTL', async ({ page }) => {
    await page.goto('/ar')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  })

  test('has no accessibility violations', async ({ page }) => {
    await page.goto('/en')
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })
})
```

```typescript
// tests/e2e/contact.spec.ts
test('contact form submits successfully', async ({ page }) => {
  await page.goto('/en/contact')
  
  await page.fill('[name="name"]', 'Test User')
  await page.fill('[name="email"]', 'test@example.com')
  await page.fill('[name="subject"]', 'Test inquiry')
  await page.fill('[name="message"]', 'This is a test message for the portfolio contact form.')
  
  await page.click('button[type="submit"]')
  
  await expect(page.locator('[role="status"]')).toContainText('Message sent')
})
```

```typescript
// tests/e2e/booking.spec.ts
test('booking flow shows available slots', async ({ page }) => {
  await page.goto('/en/book')
  
  // Select service
  await page.selectOption('[name="service"]', { index: 1 })
  
  // Select a date (first available)
  const availableDate = page.locator('[data-available="true"]').first()
  await availableDate.click()
  
  // Slots should appear
  await expect(page.locator('[data-slot]')).toHaveCount({ greaterThan: 0 })
})
```

### Critical Flow Coverage

| Flow | Test File |
|------|----------|
| Home page renders | `home.spec.ts` |
| EN/AR locale switching | `locale.spec.ts` |
| Projects listing | `projects.spec.ts` |
| Blog post renders | `blog.spec.ts` |
| Contact form submission | `contact.spec.ts` |
| Booking flow | `booking.spec.ts` |
| Google sign-in (mocked) | `auth.spec.ts` |
| Navigation keyboard | `keyboard-nav.spec.ts` |
| Accessibility (axe) per page | `a11y.spec.ts` |

---

## Coverage Targets

| Layer | Target | Tool |
|-------|--------|------|
| Utilities | 90% | Vitest |
| Hooks | 80% | Vitest |
| Components | 70% | Vitest + RTL |
| Critical flows | 100% | Playwright |

---

## Running Tests

```bash
# Unit and component tests
pnpm test

# Watch mode
pnpm test --watch

# E2E tests
pnpm playwright test

# E2E with UI
pnpm playwright test --ui

# Coverage report
pnpm test --coverage
```

---

## Related Documents

- [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) — Component structure
- [ACCESSIBILITY.md](ACCESSIBILITY.md) — axe-core usage
- [docs/04-INFRASTRUCTURE/CI_CD.md](../04-INFRASTRUCTURE/CI_CD.md) — CI pipeline integration
