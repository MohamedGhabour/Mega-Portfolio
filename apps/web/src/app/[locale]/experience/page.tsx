import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import type { Metadata } from 'next'
import { getAllExperiences } from '@/lib/api/experience'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Experience' })
  return { title: t('title') }
}

export default async function ExperiencePage() {
  const t = useTranslations('Experience')
  const experiences = await getAllExperiences()

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="mb-12">
        <p className="mb-2 text-sm font-medium tracking-widest text-[var(--color-primary)] uppercase">
          {t('title')}
        </p>
        <h1 className="mb-4 text-4xl font-bold text-[var(--color-foreground)] sm:text-5xl">
          {t('title')}
        </h1>
        <p className="text-[var(--color-muted-foreground)]">{t('subtitle')}</p>
      </div>

      <div className="relative space-y-10">
        <div className="absolute start-5 top-0 bottom-0 w-px bg-[var(--color-border)]" aria-hidden="true" />

        {experiences.map((exp) => (
          <article key={exp.id} className="relative ps-14">
            <div className="absolute start-0 top-1 flex size-10 items-center justify-center rounded-full border-2 border-[var(--color-primary)] bg-[var(--color-background)]">
              <div className="size-3 rounded-full bg-[var(--color-primary)]" />
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[var(--color-foreground)]">
                    {exp.role.en}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[var(--color-primary)]">
                      {exp.company.en}
                    </span>
                    <span className="text-xs rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[var(--color-muted-foreground)]">
                      {t(exp.type as Parameters<typeof t>[0])}
                    </span>
                    {exp.remote && (
                      <span className="text-xs rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[var(--color-muted-foreground)]">
                        {t('remote')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-sm text-[var(--color-muted-foreground)]">
                  <time dateTime={exp.startDate}>
                    {new Date(exp.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </time>
                  {' — '}
                  {exp.current ? (
                    <span className="font-medium text-[var(--color-primary)]">{t('present')}</span>
                  ) : exp.endDate ? (
                    <time dateTime={exp.endDate}>
                      {new Date(exp.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </time>
                  ) : null}
                </div>
              </div>

              <p className="mb-4 text-[var(--color-muted-foreground)]">
                {exp.description.en}
              </p>

              <div>
                <p className="mb-2 text-sm font-semibold text-[var(--color-foreground)]">
                  {t('keyHighlights')}
                </p>
                <ul className="space-y-2">
                  {exp.highlights.en.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-sm text-[var(--color-muted-foreground)]">
                      <span className="mt-0.5 text-[var(--color-primary)]" aria-hidden="true">▸</span>
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
