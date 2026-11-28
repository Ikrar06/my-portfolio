import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { ProjectList } from '@/components/case-study/project-list'
import type { Locale } from '@/i18n/routing'
import { getCodingProjects } from '@/lib/projects'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata({ params }: PageProps<'/[locale]/project'>): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: 'pages' })
  const meta = await getTranslations({ locale, namespace: 'meta' })
  return pageMetadata({ locale, pathname: '/project', title: t('projectIndex'), description: meta('description') })
}

export default async function IndexPage({ params }: PageProps<'/[locale]/project'>) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations('pages')
  const projects = await getCodingProjects(locale)

  const tIndex = await getTranslations('index')

  return <ProjectList title={t('projectIndex')} lead={tIndex('projectLead')} projects={projects} />
}
