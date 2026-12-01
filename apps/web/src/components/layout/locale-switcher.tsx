'use client'

import { useLocale } from 'next-intl'
import { usePathname, useRouter } from '@/lib/i18n/navigation'
import { cn } from '@/lib/utils'

interface LocaleSwitcherProps {
  className?: string
}

const localeNames: Record<string, string> = {
  en: 'EN',
  ar: 'ع',
}

export function LocaleSwitcher({ className }: LocaleSwitcherProps) {
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()

  function switchLocale(next: string) {
    router.replace(pathname, { locale: next })
  }

  const nextLocale = locale === 'en' ? 'ar' : 'en'

  return (
    <button
      onClick={() => switchLocale(nextLocale)}
      className={cn(
        'inline-flex h-9 items-center justify-center rounded-lg border border-[var(--color-border)]',
        'bg-[var(--color-muted)] px-3 text-sm font-medium text-[var(--color-muted-foreground)] transition-colors',
        'hover:bg-[var(--color-secondary)] hover:text-[var(--color-foreground)]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
        className
      )}
      aria-label={`Switch to ${nextLocale === 'ar' ? 'Arabic' : 'English'}`}
    >
      {localeNames[nextLocale]}
    </button>
  )
}
