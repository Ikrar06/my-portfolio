import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Hero } from '@/components/landing/hero'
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
    <>
      <Hero />
      <div className="mx-auto max-w-[80rem] px-6 md:px-10">
        {SECTIONS.map((section) => (
          <section key={section} id={section} aria-labelledby={`${section}-title`} className="scroll-mt-8 py-16">
            <h2 id={`${section}-title`} className="text-title">
              {t(section)}
            </h2>
          </section>
        ))}
      </div>
    </>
  )
}
