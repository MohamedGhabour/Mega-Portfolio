import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import type { Metadata } from 'next'
import { Link } from '@/lib/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { getAllPosts } from '@/lib/api/blog'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Blog' })
  return { title: t('title') }
}

export default async function BlogPage() {
  const t = useTranslations('Blog')
  const blogPosts = await getAllPosts()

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

      {blogPosts.length === 0 ? (
        <p className="text-[var(--color-muted-foreground)]">{t('noPosts')}</p>
      ) : (
        <div className="divide-y divide-[var(--color-border)]">
          {blogPosts.map((post) => (
            <article key={post.slug} className="group py-8">
              <div className="mb-3 flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
              <h2 className="mb-2 text-xl font-semibold text-[var(--color-foreground)] group-hover:text-[var(--color-primary)] transition-colors">
                <Link href={`/blog/${post.slug}`}>{post.title.en}</Link>
              </h2>
              <p className="mb-4 text-sm text-[var(--color-muted-foreground)]">
                {post.excerpt.en}
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-xs text-[var(--color-muted-foreground)]">
                  <time dateTime={post.publishedAt}>
                    {new Date(post.publishedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </time>
                  <span>{post.readingTime} min read</span>
                </div>
                <Link
                  href={`/blog/${post.slug}`}
                  className="text-sm font-medium text-[var(--color-primary)] hover:underline"
                >
                  {t('readMore')} →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
