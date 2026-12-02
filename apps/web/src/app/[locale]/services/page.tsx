import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import type { Metadata } from 'next'
import { Link } from '@/lib/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getAllServices } from '@/lib/api/services'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Services' })
  return { title: t('title') }
}

export default async function ServicesPage() {
  const t = useTranslations('Services')
  const services = await getAllServices()

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-12 text-center">
        <p className="mb-2 text-sm font-medium tracking-widest text-[var(--color-primary)] uppercase">
          {t('title')}
        </p>
        <h1 className="mb-4 text-4xl font-bold text-[var(--color-foreground)] sm:text-5xl">
          {t('title')}
        </h1>
        <p className="text-[var(--color-muted-foreground)]">{t('subtitle')}</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {services.map((service) => (
          <div
            key={service.id}
            className="relative rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-8 transition-all hover:border-[var(--color-primary)]/50 hover:shadow-lg"
          >
            {service.popular && (
              <Badge variant="primary" className="absolute -top-3 start-6">
                {t('popular')}
              </Badge>
            )}

            <div className="mb-5">
              <h2 className="text-xl font-bold text-[var(--color-foreground)]">
                {service.title.en}
              </h2>
              <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
                {service.description.en}
              </p>
            </div>

            <div className="mb-6">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-foreground)]">
                {t('features')}
              </p>
              <ul className="space-y-2">
                {service.features.en.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-[var(--color-muted-foreground)]">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-primary)] shrink-0" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-[var(--color-border)]">
              <div>
                <p className="text-xs text-[var(--color-muted-foreground)]">{t('startingAt')}</p>
                <p className="text-2xl font-bold text-[var(--color-foreground)]">
                  ${service.startingPrice.toLocaleString()}
                </p>
                <p className="text-xs text-[var(--color-muted-foreground)]">
                  {t('delivery', { days: service.deliveryDays })}
                </p>
              </div>
              <Button asChild>
                <Link href={`/contact?service=${service.id}`}>{t('getQuote')}</Link>
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="mt-16 rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-10 text-center">
        <h2 className="mb-3 text-2xl font-bold text-[var(--color-foreground)]">
          Have something custom in mind?
        </h2>
        <p className="mb-6 text-[var(--color-muted-foreground)]">
          Let&apos;s talk about your project and find the right solution.
        </p>
        <Button size="lg" asChild>
          <Link href="/contact">Get in touch</Link>
        </Button>
      </div>
    </div>
  )
}
