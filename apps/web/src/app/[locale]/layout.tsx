import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Geist, Geist_Mono } from 'next/font/google'
import { routing } from '@/lib/i18n/routing'
import { ThemeProvider } from '@/components/providers/theme-provider'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { SkipLink } from '@/components/layout/skip-link'
import { getSiteTheme, getSiteImages, themeToCss } from '@/lib/api/settings'
import '@/styles/globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const [t, images] = await Promise.all([getTranslations({ locale, namespace: 'Metadata' }), getSiteImages()])
  const share = images.share ? [{ url: images.share.src, width: images.share.width, height: images.share.height }] : undefined

  return {
    title: {
      template: `%s | ${t('siteName')}`,
      default: t('defaultTitle'),
    },
    description: t('defaultDescription'),
    metadataBase: new URL('https://mohamed-ghabour.info'),
    openGraph: {
      type: 'website',
      locale: locale === 'ar' ? 'ar_EG' : 'en_US',
      siteName: t('siteName'),
      ...(share ? { images: share } : {}),
    },
    twitter: {
      card: share ? 'summary_large_image' : 'summary',
      ...(share ? { images: share.map((i) => i.url) } : {}),
    },
    ...(images.icon ? { icons: { icon: [{ url: images.icon.src, type: 'image/webp', sizes: '512x512' }], apple: images.icon.src } } : {}),
  }
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params

  if (!routing.locales.includes(locale as 'en' | 'ar')) {
    notFound()
  }

  const [messages, theme, images] = await Promise.all([getMessages(), getSiteTheme(), getSiteImages()])

  return (
    <html
      lang={locale}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <style id="site-theme" dangerouslySetInnerHTML={{ __html: themeToCss(theme) }} />
      </head>
      <body>
        <ThemeProvider>
          <NextIntlClientProvider messages={messages}>
            <SkipLink label={locale === 'ar' ? 'انتقل إلى المحتوى الرئيسي' : 'Skip to main content'} />
            <Header logo={images.logo} />
            <main id="main-content" className="pt-16">
              {children}
            </main>
            <Footer />
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
