'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/lib/i18n/navigation'
import { cn } from '@/lib/utils'
import type { SiteImage } from '@/lib/api/settings'

interface NavItem {
  href: string
  label: string
}

export function Header({ logo }: { logo: SiteImage | null }) {
  const t = useTranslations('Navigation')
  const pathname = usePathname()
  const [scrolled, setScrolled] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (pathname === '/') return null

  const navItems: NavItem[] = [
    { href: '/about', label: t('about') },
    { href: '/projects', label: t('projects') },
    { href: '/blog', label: t('blog') },
    { href: '/skills', label: t('skills') },
    { href: '/services', label: t('services') },
    { href: '/contact', label: t('contact') },
  ]

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        scrolled
          ? 'border-b border-[var(--color-border)] bg-[var(--color-background)]/90 backdrop-blur-md shadow-sm'
          : 'bg-transparent'
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link
          href="/"
          className="font-semibold text-lg text-[var(--color-foreground)] hover:text-[var(--color-primary)] transition-colors"
          aria-label="Mohamed Ghabour — Home"
        >
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- served pre-sized WebP from the API
            <img src={logo.src} width={logo.width} height={logo.height} alt="Mohamed Ghabour" className="h-8 w-auto" />
          ) : (
            <>
              <span className="text-[var(--color-primary)]">MG</span>
              <span className="hidden sm:inline text-[var(--color-muted-foreground)]">.</span>
            </>
          )}
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label={t('mainNav')}>
          {navItems.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'relative px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                pathname === href
                  ? 'text-[var(--color-primary)]'
                  : 'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] hover:bg-[var(--color-muted)]'
              )}
              aria-current={pathname === href ? 'page' : undefined}
            >
              {label}
              {pathname === href && (
                <span className="absolute bottom-0 inset-x-3 h-0.5 rounded-full bg-[var(--color-primary)]" />
              )}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className={cn(
              'md:hidden inline-flex size-9 items-center justify-center rounded-lg border border-[var(--color-border)]',
              'bg-[var(--color-muted)] text-[var(--color-muted-foreground)] transition-colors',
              'hover:bg-[var(--color-secondary)]'
            )}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
          >
            {mobileOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <nav
          id="mobile-nav"
          className="md:hidden border-t border-[var(--color-border)] bg-[var(--color-background)]/95 backdrop-blur-md px-4 py-4"
          aria-label={t('mainNav')}
        >
          <ul className="flex flex-col gap-1">
            {navItems.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'block w-full rounded-lg px-4 py-3 text-sm font-medium transition-colors',
                    pathname === href
                      ? 'bg-[var(--color-muted)] text-[var(--color-primary)]'
                      : 'text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]'
                  )}
                  aria-current={pathname === href ? 'page' : undefined}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
