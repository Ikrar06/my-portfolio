import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { About } from '@/components/landing/about'
import { Contact } from '@/components/landing/contact'
import { Experience } from '@/components/landing/experience'
import { Hero } from '@/components/landing/hero'
import { Leadership } from '@/components/landing/leadership'
import { SelectedWork } from '@/components/landing/selected-work'
import { CellRail } from '@/components/site/cell-rail'
import { CellWatcher } from '@/components/site/cell-watcher'
import { getAbout } from '@/data/about'
import { getExperience } from '@/data/experience'
import { getSelectedWork } from '@/data/work'
import type { Locale } from '@/i18n/routing'
import { getActivity } from '@/lib/github/activity'
import { pageMetadata } from '@/lib/seo'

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
  const [work, activity] = await Promise.all([getSelectedWork(locale), getActivity()])
  const experience = getExperience(locale)

  return (
    <>
      <CellWatcher />
      <CellRail />
      <Hero />
      <SelectedWork featured={work.featured} listed={work.listed} total={work.total} />
      <Experience roles={experience.engineering} />
      <About {...getAbout(locale)} activity={activity} />
      <Leadership roles={experience.leadership} />
      <Contact />
    </>
  )
}
