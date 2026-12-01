import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import type { Metadata } from 'next'
import { Button } from '@/components/ui/button'
import { Link } from '@/lib/i18n/navigation'
import { experiences } from '@/data/experience'
import { skillCategories } from '@/data/skills'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'About' })
  return { title: t('title') }
}

export default function AboutPage() {
  const t = useTranslations('About')
  const expT = useTranslations('Experience')

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      {/* Header */}
      <div className="mb-16">
        <p className="mb-2 text-sm font-medium tracking-widest text-[var(--color-primary)] uppercase">
          {t('title')}
        </p>
        <h1 className="mb-6 text-4xl font-bold text-[var(--color-foreground)] sm:text-5xl">
          {t('title')}
        </h1>
        <p className="text-lg text-[var(--color-muted-foreground)] max-w-2xl">
          {t('bio')}
        </p>
      </div>

      {/* Skills summary */}
      <section className="mb-16" aria-labelledby="skills-heading">
        <h2 id="skills-heading" className="mb-8 text-2xl font-bold text-[var(--color-foreground)]">
          {t('whatIDo')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {skillCategories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"
            >
              <h3 className="mb-3 font-semibold text-[var(--color-foreground)]">
                {cat.label.en}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {cat.skills.map((skill) => (
                  <span
                    key={skill.name}
                    className="rounded-md border border-[var(--color-border)] bg-[var(--color-muted)] px-2 py-0.5 text-xs text-[var(--color-muted-foreground)]"
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Experience */}
      <section className="mb-16" aria-labelledby="experience-heading">
        <h2 id="experience-heading" className="mb-8 text-2xl font-bold text-[var(--color-foreground)]">
          {t('experience')}
        </h2>
        <div className="relative space-y-8">
          <div className="absolute start-4 top-0 bottom-0 w-px bg-[var(--color-border)]" aria-hidden="true" />
          {experiences.map((exp) => (
            <div key={exp.id} className="relative ps-12">
              <div className="absolute start-0 top-1 flex size-8 items-center justify-center rounded-full border-2 border-[var(--color-primary)] bg-[var(--color-background)]">
                <div className="size-2 rounded-full bg-[var(--color-primary)]" />
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
                <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-[var(--color-foreground)]">
                      {exp.role.en}
                    </h3>
                    <p className="text-sm font-medium text-[var(--color-primary)]">
                      {exp.company.en}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-xs text-[var(--color-muted-foreground)]">
                      {exp.startDate} — {exp.current ? expT('present') : exp.endDate}
                    </p>
                    <p className="text-xs text-[var(--color-muted-foreground)]">
                      {exp.location.en} {exp.remote && `· ${expT('remote')}`}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-[var(--color-muted-foreground)]">
                  {exp.description.en}
                </p>
                <ul className="mt-3 space-y-1">
                  {exp.highlights.en.map((h) => (
                    <li
                      key={h}
                      className="flex gap-2 text-sm text-[var(--color-muted-foreground)]"
                    >
                      <span className="mt-1 text-[var(--color-primary)]" aria-hidden="true">▸</span>
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <div className="flex flex-wrap gap-4">
        <Button asChild>
          <Link href="/contact">Get in touch</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/projects">View my projects</Link>
        </Button>
      </div>
    </div>
  )
}
