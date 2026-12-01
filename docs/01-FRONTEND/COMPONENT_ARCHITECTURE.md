# Component Architecture

This document defines the component taxonomy, composition patterns, and rules for the Server/Client boundary.

---

## Component Taxonomy

Components are organized into four levels of abstraction.

### Level 1: Primitives (`components/ui/`)

Atomic, unstyled-but-tokenized base components wrapping Radix UI primitives. They have no business logic and no data fetching. They accept only presentational props.

**Rules:**
- Must be `'use client'` because Radix UI uses hooks internally
- Must accept a `className` prop for Tailwind overrides
- Must forward refs where the underlying element is interactive
- Must have correct ARIA attributes (Radix handles most of this)

**Examples:** `Button`, `Input`, `Dialog`, `Select`, `Tabs`, `Tooltip`, `Badge`

```typescript
// components/ui/button.tsx
'use client'

import * as React from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        aria-busy={loading}
        disabled={props.disabled || loading}
        {...props}
      >
        {loading ? <span aria-hidden>…</span> : children}
      </button>
    )
  }
)
Button.displayName = 'Button'
```

### Level 2: Layout Components (`components/layout/`)

Structural components that define page regions. May be Server or Client depending on whether they need interactivity.

**Rules:**
- `Header` and `Footer` are Server Components (no interaction needed at the wrapper level)
- `LocaleSwitcher` and `ThemeToggle` are Client Components (user interaction)
- Layout components never fetch data — data is passed down or handled by inner feature components

### Level 3: Feature Components (`features/{name}/`)

Components that implement a specific product capability. May mix Server and Client. Allowed to fetch data at the Server Component level.

**Rules:**
- Server Component: fetches data, passes to children
- Client Component: handles interaction, calls mutations
- Keep feature boundary clear: `features/projects/` has no imports from `features/blog/`
- Shared types go in `packages/types/`, not duplicated across features

**Example composition:**

```tsx
// features/projects/project-grid.tsx — Server Component
import { ProjectCard } from './project-card'
import { fetchProjects } from '@/lib/api/projects'

export async function ProjectGrid({ locale }: { locale: string }) {
  const projects = await fetchProjects({ locale, status: 'published' })
  return (
    <ul role="list" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {projects.map((p) => (
        <li key={p.id}>
          <ProjectCard project={p} locale={locale} />
        </li>
      ))}
    </ul>
  )
}
```

```tsx
// features/contact/contact-form.tsx — Client Component
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { contactSchema } from './schema'
import { useSubmitContact } from '@/hooks/use-contact'

export function ContactForm() {
  const form = useForm({ resolver: zodResolver(contactSchema) })
  const mutation = useSubmitContact()

  return (
    <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))}>
      {/* fields */}
    </form>
  )
}
```

### Level 4: Page Components (`app/[locale]/**/page.tsx`)

Top-level route components. Always Server Components (they may render Client Components within them). Responsible for:
- Calling `generateMetadata` for SEO
- Rendering the page layout
- Wrapping data-fetching feature components in `<Suspense>`

**Rules:**
- Never contain UI logic directly — delegate to feature components
- Always export `generateMetadata` or use a static `metadata` export

---

## Server/Client Boundary Rules

### What Must Be a Client Component

| Requirement | Reason |
|-------------|--------|
| `useState`, `useReducer`, `useEffect` | Hooks require browser runtime |
| Event handlers (`onClick`, `onChange`) | Cannot serialize to HTML |
| Browser APIs (`window`, `document`, `navigator`) | Not available on server |
| Radix UI primitives | Use hooks internally |
| Auth.js `useSession` | Requires React context |
| TanStack Query hooks | Require React context |
| Animation libraries (Framer Motion) | Use hooks and browser APIs |

### What Should Be a Server Component

| Benefit | Example |
|---------|---------|
| Data fetching without waterfalls | `ProjectGrid` fetches projects |
| Access to `cookies()` or `headers()` | Auth middleware checks |
| Reduced client bundle size | Static content components |
| Server-only secrets (API keys) | Cannot leak to client |

### Boundary Rule: "Push Client Down"

When a large section needs one interactive sub-element, **don't mark the whole section as a Client Component**. Instead, extract the interactive element:

```tsx
// WRONG: entire section is a client component because of one button
'use client'
export function ProjectSection({ projects }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <section>
      {projects.map(...)}  {/* This could be server-rendered */}
      <button onClick={() => setExpanded(!expanded)}>Show more</button>
    </section>
  )
}

// CORRECT: only the interactive element is a client component
export function ProjectSection({ projects }) {  // Server Component
  return (
    <section>
      {projects.map(...)}  {/* Server-rendered */}
      <ShowMoreButton />  {/* Client Component */}
    </section>
  )
}
```

---

## Composition Patterns

### Data Passing: Server → Client

Server Components pass serializable data to Client Components via props. Data must be serializable (no class instances, no functions, no `Date` objects — use ISO strings).

```tsx
// Server Component
import { ClientChart } from './client-chart'

export async function StatsSection() {
  const data = await fetchStats()
  // Transform non-serializable types before passing
  return <ClientChart data={data.map((d) => ({ ...d, date: d.date.toISOString() }))} />
}
```

### Slots (children)

Use `children` to inject Client Components into Server Component layouts, keeping the layout server-rendered:

```tsx
// layout.tsx (Server)
export default function Layout({ children, modal }: { children: React.ReactNode, modal: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
      {modal}
      <Footer />
    </>
  )
}
```

---

## Naming Rules

| Pattern | Rule |
|---------|------|
| `ProjectCard` | Noun components: entity + visual form |
| `ContactForm` | Form components: entity + "Form" |
| `useBooking` | Hooks: "use" + noun |
| `fetchProjects` | Server fetchers: "fetch" + noun (plural) |
| `submitContact` | Mutation actions: verb + noun |

---

## Testing Requirements

- Primitives (`components/ui/`): render tests with React Testing Library, keyboard navigation tests
- Feature components: test with mock API responses, test error states and loading states
- Server Components: tested via Next.js rendering in integration tests or via Playwright E2E

See [TESTING_STRATEGY.md](TESTING_STRATEGY.md) for the complete testing strategy.

---

## Related Documents

- [APPLICATION_STRUCTURE.md](APPLICATION_STRUCTURE.md) — Directory layout
- [DESIGN_SYSTEM_CONTRACT.md](DESIGN_SYSTEM_CONTRACT.md) — Design token integration
- [ACCESSIBILITY.md](ACCESSIBILITY.md) — WCAG requirements per component type
