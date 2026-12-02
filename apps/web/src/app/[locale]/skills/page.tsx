import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import type { Metadata } from 'next'
import { getSkillCategories } from '@/lib/api/skills'
import { cn } from '@/lib/utils'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Skills' })
  return { title: t('title') }
}

export default async function SkillsPage() {
  const t = useTranslations('Skills')
  const skillCategories = await getSkillCategories()

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <div className="mb-12">
        <p className="mb-2 text-sm font-medium tracking-widest text-[var(--color-primary)] uppercase">
          {t('title')}
        </p>
        <h1 className="mb-4 text-4xl font-bold text-[var(--color-foreground)] sm:text-5xl">
          {t('title')}
        </h1>
        <p className="text-[var(--color-muted-foreground)]">{t('subtitle')}</p>
      </div>

      <div className="grid gap-10">
        {skillCategories.map((cat) => (
          <section key={cat.id} aria-labelledby={`cat-${cat.id}`}>
            <h2
              id={`cat-${cat.id}`}
              className="mb-6 text-xl font-semibold text-[var(--color-foreground)]"
            >
              {cat.label.en}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {cat.skills.map((skill) => (
                <div
                  key={skill.name}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-medium text-[var(--color-foreground)]">
                      {skill.name}
                    </span>
                    <span className="text-sm font-semibold text-[var(--color-primary)]">
                      {skill.level}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--color-muted)]">
                    <div
                      className={cn(
                        'h-full rounded-full bg-[var(--color-primary)] transition-all duration-700',
                        skill.level >= 90 ? 'opacity-100' : 'opacity-90'
                      )}
                      style={{ width: `${skill.level}%` }}
                      role="progressbar"
                      aria-valuenow={skill.level}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${skill.name}: ${skill.level}%`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
