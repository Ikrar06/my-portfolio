import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Locale } from '@/i18n/routing'

const SECTIONS = ['work', 'about', 'contact'] as const

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations('nav')

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-semibold tracking-tight">Ikrar Gempur Tirani</h1>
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
