# Internationalization

This document covers the next-intl setup, locale routing, translation file conventions, RTL layout, and date/number formatting.

---

## Supported Locales

| Locale | Language | Direction | Status |
|--------|----------|-----------|--------|
| `en` | English | LTR | Launch |
| `ar` | Arabic (Modern Standard) | RTL | Launch |

Additional locales can be added in Phase 6+ by adding to `config/locales.ts` and creating the corresponding `messages/` file.

---

## next-intl Architecture

next-intl operates in two modes:
- **Server Components**: Messages are loaded server-side via `getRequestConfig`. No client-side bundle.
- **Client Components**: Messages are passed via `NextIntlClientProvider`. Only the namespace needed by client components is included in the bundle.

---

## Configuration Files

### next.config.ts

```typescript
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/lib/i18n/request.ts')

export default withNextIntl({
  // other Next.js configuration
})
```

### src/lib/i18n/request.ts

```typescript
import { getRequestConfig } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { locales } from '@/config/locales'

export default getRequestConfig(async ({ locale }) => {
  // Validate that the incoming locale is supported
  if (!locales.includes(locale as any)) notFound()

  return {
    messages: (await import(`../../../messages/${locale}.json`)).default,
    // Optional: Override number/date formats per locale
    formats: {
      dateTime: {
        short: { day: 'numeric', month: 'short', year: 'numeric' },
        long: { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' },
      },
      number: {
        precise: { maximumFractionDigits: 5 },
      },
    },
  }
})
```

### src/lib/i18n/navigation.ts

```typescript
import { createNavigation } from 'next-intl/navigation'
import { locales, defaultLocale } from '@/config/locales'

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation({
  locales,
  defaultLocale,
})
```

---

## Translation File Structure

Translation files live in `messages/` at the root of `apps/web/`.

```
apps/web/
└── messages/
    ├── en.json
    └── ar.json
```

### Namespace Convention

Namespaces mirror feature folder names. Shared strings use a `Common` namespace.

```json
// messages/en.json
{
  "Common": {
    "loading": "Loading...",
    "error": "Something went wrong",
    "tryAgain": "Try again",
    "readMore": "Read more",
    "viewAll": "View all"
  },
  "Navigation": {
    "home": "Home",
    "about": "About",
    "projects": "Projects",
    "blog": "Blog",
    "skills": "Skills",
    "experience": "Experience",
    "services": "Services",
    "contact": "Contact",
    "signIn": "Sign in",
    "signOut": "Sign out",
    "account": "My account"
  },
  "Projects": {
    "title": "Projects",
    "subtitle": "A selection of my work",
    "viewProject": "View project",
    "technologies": "Technologies",
    "viewCode": "View source",
    "viewLive": "View live"
  },
  "Contact": {
    "title": "Get in touch",
    "name": "Full name",
    "email": "Email address",
    "subject": "Subject",
    "message": "Message",
    "submit": "Send message",
    "success": "Message sent! I'll get back to you within 48 hours.",
    "error": "Failed to send message. Please try again."
  },
  "Booking": {
    "title": "Book a consultation",
    "selectService": "Select a service",
    "selectDate": "Choose a date",
    "selectTime": "Choose a time",
    "yourDetails": "Your details",
    "confirmBooking": "Confirm booking",
    "success": "Booking submitted! You'll receive a confirmation email shortly.",
    "noSlots": "No availability on this date"
  }
}
```

```json
// messages/ar.json
{
  "Common": {
    "loading": "جارٍ التحميل...",
    "error": "حدث خطأ ما",
    "tryAgain": "حاول مجدداً",
    "readMore": "اقرأ المزيد",
    "viewAll": "عرض الكل"
  },
  "Navigation": {
    "home": "الرئيسية",
    "about": "نبذة عني",
    "projects": "المشاريع",
    "blog": "المدونة",
    "skills": "المهارات",
    "experience": "الخبرة",
    "services": "الخدمات",
    "contact": "تواصل",
    "signIn": "تسجيل الدخول",
    "signOut": "تسجيل الخروج",
    "account": "حسابي"
  }
}
```

---

## Usage in Server Components

```typescript
import { getTranslations } from 'next-intl/server'

export async function ProjectsPage({ params }: { params: { locale: string } }) {
  const t = await getTranslations({ locale: params.locale, namespace: 'Projects' })

  return (
    <main>
      <h1>{t('title')}</h1>
      <p>{t('subtitle')}</p>
    </main>
  )
}
```

---

## Usage in Client Components

```typescript
// app/[locale]/layout.tsx — pass messages to client provider
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'

export default async function LocaleLayout({ children, params: { locale } }) {
  const messages = await getMessages()

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  )
}
```

```typescript
// In a Client Component
'use client'
import { useTranslations } from 'next-intl'

export function ContactForm() {
  const t = useTranslations('Contact')

  return (
    <form>
      <label htmlFor="name">{t('name')}</label>
      <input id="name" name="name" />
    </form>
  )
}
```

**Optimization:** Only pass the namespaces needed by Client Components to avoid bloating the client bundle. If only `Contact` is needed in client components, pass only that namespace:

```typescript
import pick from 'lodash.pick'
// or manually:
const clientMessages = { Contact: messages.Contact, Common: messages.Common }
```

---

## RTL Layout

RTL is applied at the HTML level via the `dir` attribute on `<html>`:

```typescript
// app/[locale]/layout.tsx
export default async function LocaleLayout({ children, params: { locale } }) {
  const dir = locale === 'ar' ? 'rtl' : 'ltr'

  return (
    <html lang={locale} dir={dir}>
      <body>{children}</body>
    </html>
  )
}
```

**CSS logical properties** (preferred over directional):

| Avoid | Use instead |
|-------|------------|
| `margin-left` | `margin-inline-start` |
| `margin-right` | `margin-inline-end` |
| `padding-left` | `padding-inline-start` |
| `padding-right` | `padding-inline-end` |
| `left: 0` | `inset-inline-start: 0` |
| `text-align: left` | `text-align: start` |

**Tailwind logical utilities:**

```
ms-4   → margin-inline-start: 1rem
me-4   → margin-inline-end: 1rem
ps-4   → padding-inline-start: 1rem
pe-4   → padding-inline-end: 1rem
```

**Icon direction:** Icons that indicate direction (arrows, chevrons) must flip in RTL. Use CSS transform or separate RTL icon variants:

```tsx
<ChevronRightIcon className="rtl:-scale-x-100" />
```

---

## Date and Number Formatting

Use next-intl's formatting utilities:

```typescript
import { useFormatter } from 'next-intl'

export function BlogPostDate({ date }: { date: string }) {
  const format = useFormatter()
  return <time dateTime={date}>{format.dateTime(new Date(date), 'long')}</time>
}
```

```typescript
// In Server Components
import { getFormatter } from 'next-intl/server'

export async function ProjectStats({ locale, stats }) {
  const format = await getFormatter({ locale })
  return <span>{format.number(stats.linesOfCode, { notation: 'compact' })}</span>
}
```

Arabic numbers will be rendered in Eastern Arabic numerals by default for `ar` locale when using `Intl.NumberFormat`. If Western numerals are preferred for Arabic, explicitly set `numberingSystem`:

```typescript
format.number(value, { numberingSystem: 'latn' })
```

---

## Missing Translation Fallback

If a key is missing in `ar.json`, next-intl falls back to `en.json` and logs a warning (in development). This prevents crashes but should not mask incomplete translations.

**Rule:** Before marking any page as "Arabic complete", verify every visible string is translated. Use next-intl's `missingTranslationHandler` in development to surface warnings.

---

## Related Documents

- [ROUTING_AND_NAVIGATION.md](ROUTING_AND_NAVIGATION.md) — Locale routing and middleware
- [DESIGN_SYSTEM_CONTRACT.md](DESIGN_SYSTEM_CONTRACT.md) — RTL layout and CSS logical properties
