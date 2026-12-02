import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Link } from '@/lib/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getProjectBySlug, getAllProjectSlugs } from '@/data/projects'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params
  const project = getProjectBySlug(slug)
  if (!project) return {}
  return { title: project.title[locale as 'en' | 'ar'] ?? project.title.en }
}

export const dynamicParams = true

export function generateStaticParams() {
  return getAllProjectSlugs().map((slug) => ({ slug }))
}

export default async function ProjectPage({ params }: Props) {
  const { slug, locale } = await params
  const project = getProjectBySlug(slug)

  if (!project) notFound()

  const t = await getTranslations({ locale, namespace: 'Projects' })
  const lang = locale as 'en' | 'ar'

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      {/* Back */}
      <Link
        href="/projects"
        className="mb-8 inline-flex items-center gap-2 text-sm text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
        {t('title')}
      </Link>

      {/* Hero image */}
      <div className="mb-10 aspect-video overflow-hidden rounded-2xl bg-[var(--color-muted)]">
        <div className="size-full bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-accent)]/20 flex items-center justify-center">
          <span className="text-8xl font-bold text-[var(--color-primary)]/20">
            {project.title.en.charAt(0)}
          </span>
        </div>
      </div>

      {/* Meta */}
      <div className="mb-6 flex flex-wrap gap-2">
        {project.tags.map((tag) => (
          <Badge key={tag} variant="secondary">
            {tag}
          </Badge>
        ))}
      </div>

      <h1 className="mb-4 text-4xl font-bold text-[var(--color-foreground)] sm:text-5xl">
        {project.title[lang]}
      </h1>
      <p className="mb-8 text-lg text-[var(--color-muted-foreground)]">
        {project.description[lang]}
      </p>

      {/* Links */}
      <div className="mb-12 flex flex-wrap gap-4">
        {project.liveUrl && (
          <Button asChild>
            <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
              {t('liveDemo')}
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
            </a>
          </Button>
        )}
        {project.githubUrl && (
          <Button variant="outline" asChild>
            <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">
              {t('viewCode')}
            </a>
          </Button>
        )}
      </div>

      {/* Details */}
      <div className="grid gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">Year</p>
          <p className="mt-1 font-semibold">{project.year}</p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">Category</p>
          <p className="mt-1 font-semibold capitalize">{project.category}</p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">Status</p>
          <p className="mt-1 font-semibold capitalize">{project.status.replace('-', ' ')}</p>
        </div>
      </div>
    </div>
  )
}
