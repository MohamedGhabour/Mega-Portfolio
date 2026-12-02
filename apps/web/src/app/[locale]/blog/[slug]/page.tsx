import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Link } from '@/lib/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { getPostBySlug, getAllPostSlugs } from '@/data/blog'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params
  const post = getPostBySlug(slug)
  if (!post) return {}
  return {
    title: post.title[locale as 'en' | 'ar'] ?? post.title.en,
    description: post.excerpt[locale as 'en' | 'ar'] ?? post.excerpt.en,
  }
}

export const dynamicParams = true
export const revalidate = 3600

export function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }))
}

export default async function BlogPostPage({ params }: Props) {
  const { slug, locale } = await params
  const post = getPostBySlug(slug)
  if (!post) notFound()

  const t = await getTranslations({ locale, namespace: 'Blog' })
  const lang = locale as 'en' | 'ar'

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <Link
        href="/blog"
        className="mb-8 inline-flex items-center gap-2 text-sm text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
        {t('title')}
      </Link>

      {/* Cover */}
      <div className="mb-10 aspect-video overflow-hidden rounded-2xl bg-[var(--color-muted)]">
        <div className="size-full bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-accent)]/10" />
      </div>

      {/* Tags */}
      <div className="mb-4 flex flex-wrap gap-2">
        {post.tags.map((tag) => (
          <Badge key={tag} variant="secondary">
            {tag}
          </Badge>
        ))}
      </div>

      {/* Meta */}
      <div className="mb-6 flex items-center gap-4 text-sm text-[var(--color-muted-foreground)]">
        <time dateTime={post.publishedAt}>
          {new Date(post.publishedAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </time>
        <span>·</span>
        <span>{post.readingTime} min read</span>
      </div>

      <h1 className="mb-6 text-4xl font-bold text-[var(--color-foreground)] sm:text-5xl leading-tight">
        {post.title[lang]}
      </h1>

      <p className="mb-10 text-lg text-[var(--color-muted-foreground)] leading-relaxed">
        {post.excerpt[lang]}
      </p>

      {/* Content placeholder */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-8 text-center">
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Full article content will be loaded from the CMS when the backend is live.
        </p>
      </div>
    </div>
  )
}
