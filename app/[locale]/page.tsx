import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { DitherFigure } from '@/components/figure/dither-figure'
import type { Locale } from '@/i18n/routing'
import { pageMetadata } from '@/lib/seo'

const SECTIONS = ['work', 'about', 'contact'] as const

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: 'meta' })
  const metadata = pageMetadata({ locale, pathname: '/', title: t('title'), description: t('description') })
  // The home page title is the site title itself, not "<page> — <site>".
  return { ...metadata, title: { absolute: t('title') } }
}

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations('nav')

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-semibold tracking-tight">Ikrar Gempur Tirani</h1>
      <DitherFigure
        name="portrait"
        alt="Ikrar Gempur Tirani"
        number="FIG. 00"
        enter
        className="mt-8 [--dither-unit:1px] md:[--dither-unit:2px]"
      />
      {SECTIONS.map((section) => (
        <section key={section} id={section} aria-labelledby={`${section}-title`} className="mt-16 scroll-mt-8">
          <h2 id={`${section}-title`} className="font-mono text-sm uppercase tracking-wider text-muted">
            {t(section)}
          </h2>
        </section>
      ))}
    </div>
  )
}
