import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { Link } from '@/lib/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { getFeaturedProjects } from '@/lib/api/projects'
import { getFeaturedPosts } from '@/lib/api/blog'
import { getAllServices } from '@/lib/api/services'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Home' })
  return { title: t('title') }
}

export default async function HomePage() {
  const t = useTranslations('Home')
  const [featuredProjects, latestPosts, services] = await Promise.all([
    getFeaturedProjects(),
    getFeaturedPosts(),
    getAllServices(),
  ])

  return (
    <>
      {/* Hero */}
      <section className="relative flex min-h-[90vh] flex-col items-center justify-center px-4 text-center">
        <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <div className="absolute left-1/2 top-1/3 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--color-primary)]/5 blur-3xl" />
        </div>

        <p className="mb-4 text-sm font-medium tracking-widest text-[var(--color-muted-foreground)] uppercase">
          {t('hero.greeting')}
        </p>
        <h1 className="mb-4 text-5xl font-bold tracking-tight text-[var(--color-foreground)] sm:text-6xl lg:text-7xl">
          {t('hero.name')}
        </h1>
        <p className="mb-6 text-xl font-medium text-[var(--color-primary)] sm:text-2xl">
          {t('hero.role')}
        </p>
        <p className="mb-10 max-w-xl text-base text-[var(--color-muted-foreground)] sm:text-lg">
          {t('hero.tagline')}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/projects">{t('hero.cta')}</Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/contact">{t('hero.ctaSecondary')}</Link>
          </Button>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 inset-x-0 flex justify-center" aria-hidden="true">
          <div className="flex h-10 w-6 items-start justify-center rounded-full border-2 border-[var(--color-border)] p-1">
            <div className="h-2 w-1 animate-bounce rounded-full bg-[var(--color-muted-foreground)]" />
          </div>
        </div>
      </section>

      {/* Featured Projects */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex items-end justify-between">
            <div>
              <p className="mb-2 text-sm font-medium tracking-widest text-[var(--color-primary)] uppercase">
                {t('featuredProjects')}
              </p>
              <h2 className="text-3xl font-bold text-[var(--color-foreground)] sm:text-4xl">
                {t('featuredProjects')}
              </h2>
            </div>
            <Link
              href="/projects"
              className="hidden text-sm font-medium text-[var(--color-primary)] hover:underline sm:block"
            >
              {t('viewAll')} →
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProjects.slice(0, 3).map((project) => (
              <Card
                key={project.slug}
                className="group overflow-hidden transition-all duration-300 hover:border-[var(--color-primary)]/50 hover:shadow-lg"
              >
                <div className="aspect-video bg-[var(--color-muted)] overflow-hidden">
                  <div className="size-full bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-accent)]/10 flex items-center justify-center">
                    <span className="text-4xl font-bold text-[var(--color-primary)]/30">
                      {project.title.en.charAt(0)}
                    </span>
                  </div>
                </div>
                <CardHeader>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {project.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <CardTitle className="group-hover:text-[var(--color-primary)] transition-colors">
                    {project.title.en}
                  </CardTitle>
                  <CardDescription>{project.summary.en}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Link
                    href={`/projects/${project.slug}`}
                    className="text-sm font-medium text-[var(--color-primary)] hover:underline"
                  >
                    View project →
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-8 flex justify-center sm:hidden">
            <Button variant="outline" asChild>
              <Link href="/projects">{t('viewAll')}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Services strip */}
      <section className="border-y border-[var(--color-border)] bg-[var(--color-muted)]/50 py-20 px-4">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <p className="mb-2 text-sm font-medium tracking-widest text-[var(--color-primary)] uppercase">
              {t('servicesTitle')}
            </p>
            <h2 className="text-3xl font-bold text-[var(--color-foreground)] sm:text-4xl">
              {t('servicesTitle')}
            </h2>
            <p className="mt-4 text-[var(--color-muted-foreground)]">{t('servicesSubtitle')}</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <div
                key={service.id}
                className="relative rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 transition-all hover:border-[var(--color-primary)]/50 hover:shadow-md"
              >
                {service.popular && (
                  <Badge variant="primary" className="absolute -top-2.5 start-4">
                    Popular
                  </Badge>
                )}
                <h3 className="mb-2 font-semibold text-[var(--color-foreground)]">
                  {service.title.en}
                </h3>
                <p className="mb-4 text-sm text-[var(--color-muted-foreground)]">
                  {service.description.en}
                </p>
                <p className="text-sm font-medium text-[var(--color-primary)]">
                  From ${service.startingPrice.toLocaleString()}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Button asChild>
              <Link href="/services">View all services</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Latest blog posts */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex items-end justify-between">
            <div>
              <p className="mb-2 text-sm font-medium tracking-widest text-[var(--color-primary)] uppercase">
                {t('latestPosts')}
              </p>
              <h2 className="text-3xl font-bold text-[var(--color-foreground)] sm:text-4xl">
                {t('latestPosts')}
              </h2>
            </div>
            <Link
              href="/blog"
              className="hidden text-sm font-medium text-[var(--color-primary)] hover:underline sm:block"
            >
              {t('viewAll')} →
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {latestPosts.map((post) => (
              <Card
                key={post.slug}
                className="group transition-all hover:border-[var(--color-primary)]/50 hover:shadow-md"
              >
                <CardHeader>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {post.tags.slice(0, 2).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <CardTitle className="group-hover:text-[var(--color-primary)] transition-colors">
                    {post.title.en}
                  </CardTitle>
                  <CardDescription>{post.excerpt.en}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-[var(--color-muted-foreground)]">
                    <time dateTime={post.publishedAt}>
                      {new Date(post.publishedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </time>
                    <span>{post.readingTime} min read</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-[var(--color-border)] py-20 px-4 text-center">
        <div className="mx-auto max-w-2xl">
          <h2 className="mb-4 text-3xl font-bold text-[var(--color-foreground)] sm:text-4xl">
            Let&apos;s build something together
          </h2>
          <p className="mb-8 text-[var(--color-muted-foreground)]">
            Have a project in mind? I&apos;d love to hear about it and explore how we can work together.
          </p>
          <Button size="lg" asChild>
            <Link href="/contact">Get in touch</Link>
          </Button>
        </div>
      </section>
    </>
  )
}
