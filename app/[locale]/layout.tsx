import { Arrivals } from '@/components/motion/arrivals'
import { MotionProvider } from '@/components/motion/motion-provider'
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
import { SITE_NAME, SITE_URL } from '@/lib/seo'
import '../../styles/globals.css'
import { ARRIVE_SCRIPT } from '@/lib/motion/arrive'
import { HIDDEN_TRANSITION_SCRIPT } from '@/lib/motion/hidden-transition'

/** Only the two site languages exist; anything else is a 404 at the routing level. */
export const dynamicParams = false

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
    verification: { google: 'YMGy-xLqu4sGFHbgPyxg3CJAN1bpomnZX0X4wCUAWT8' },
  }
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Before first paint: hold back what arrives on scroll, only where that can be undone. */}
        <script dangerouslySetInnerHTML={{ __html: ARRIVE_SCRIPT }} />
        {/* Before Next's own scripts, which would report it first. */}
        <script dangerouslySetInnerHTML={{ __html: HIDDEN_TRANSITION_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <NextIntlClientProvider>
            <MotionProvider>
              <SkipLink />
              <Nav />
              <Arrivals />
              <main id="content" tabIndex={-1} className="outline-none">
                {children}
              </main>
              <Footer />
            </MotionProvider>
          </NextIntlClientProvider>
        </ThemeProvider>
        <StructuredData />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
