import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import type { Metadata } from 'next'
import { Link } from '@/lib/i18n/navigation'
import { Button } from '@/components/ui/button'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Booking' })
  return { title: t('title') }
}

export default function BookingPage() {
  const t = useTranslations('Booking')

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 text-center">
      <div className="mb-10">
        <div className="mb-6 flex justify-center">
          <div className="flex size-20 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]">
            <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-primary)]" aria-hidden="true">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/>
              <line x1="16" x2="16" y1="2" y2="6"/>
              <line x1="8" x2="8" y1="2" y2="6"/>
              <line x1="3" x2="21" y1="10" y2="10"/>
              <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>
            </svg>
          </div>
        </div>

        <p className="mb-2 text-sm font-medium tracking-widest text-[var(--color-primary)] uppercase">
          {t('title')}
        </p>
        <h1 className="mb-4 text-4xl font-bold text-[var(--color-foreground)] sm:text-5xl">
          {t('title')}
        </h1>
        <p className="text-[var(--color-muted-foreground)]">{t('subtitle')}</p>
      </div>

      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-10">
        <div className="mb-6 flex justify-center">
          <div className="rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-4 py-1.5 text-sm font-medium text-[var(--color-primary)]">
            Coming soon
          </div>
        </div>
        <p className="mb-8 text-[var(--color-muted-foreground)]">{t('comingSoon')}</p>
        <Button asChild>
          <Link href="/contact">Go to contact form</Link>
        </Button>
      </div>
    </div>
  )
}
