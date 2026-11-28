import { getTranslations, setRequestLocale } from 'next-intl/server'
import { ProjectList } from '@/components/case-study/project-list'
import type { Locale } from '@/i18n/routing'
import { getCodingProjects } from '@/lib/projects'

export default async function IndexPage({ params }: PageProps<'/[locale]/project'>) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations('pages')
  const projects = await getCodingProjects(locale)

  return <ProjectList title={t('projectIndex')} basePath="/project" projects={projects} />
}
