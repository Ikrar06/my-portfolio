import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { DesignArchive } from '@/components/case-study/design-archive'
import type { Locale } from '@/i18n/routing'
import { loadDesignArchive } from '@/lib/content/archive'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata({ params }: PageProps<'/[locale]/design'>): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: 'pages' })
  // Its own description, not the home page's: what this page lists.
  const index = await getTranslations({ locale, namespace: 'index' })
  return pageMetadata({ locale, pathname: '/design', title: t('designIndex'), description: index('designLead') })
}

export default async function IndexPage({ params }: PageProps<'/[locale]/design'>) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations('pages')
  const tIndex = await getTranslations('index')
  const archive = await loadDesignArchive(locale)

  return <DesignArchive title={t('designIndex')} lead={tIndex('designLead')} archive={archive} />
}
