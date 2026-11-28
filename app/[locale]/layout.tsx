import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { fontVariables } from '@/app/fonts'
import { Footer } from '@/components/site/footer'
import { Nav } from '@/components/site/nav'
import { SkipLink } from '@/components/site/skip-link'
import { ThemeProvider } from '@/components/theme/theme-provider'
import { StructuredData } from '@/components/structured-data'
import { routing } from '@/i18n/routing'
import { alternatesFor, OG_LOCALE, SITE_NAME, SITE_URL } from '@/lib/seo'
import '../../styles/globals.css'

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'meta' })

  return {
    title: { default: t('title'), template: `%s — ${SITE_NAME}` },
    description: t('description'),
    metadataBase: new URL(SITE_URL),
    alternates: alternatesFor('/', locale),
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      title: t('title'),
      description: t('description'),
      url: alternatesFor('/', locale).canonical,
    },
    twitter: { card: 'summary_large_image', title: t('title'), description: t('description') },
    verification: { google: 'YMGy-xLqu4sGFHbgPyxg3CJAN1bpomnZX0X4wCUAWT8' },
  }
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <NextIntlClientProvider>
            <SkipLink />
            <Nav />
            <main id="content" tabIndex={-1} className="outline-none">
              {children}
            </main>
            <Footer />
          </NextIntlClientProvider>
        </ThemeProvider>
        <StructuredData />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
