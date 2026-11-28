import { getTranslations, setRequestLocale } from 'next-intl/server'
import { ProjectList } from '@/components/case-study/project-list'
import type { Locale } from '@/i18n/routing'
import { getDesignProjects } from '@/lib/projects'

export default async function IndexPage({ params }: PageProps<'/[locale]/design'>) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const t = await getTranslations('pages')
  const projects = await getDesignProjects(locale)

  return <ProjectList title={t('designIndex')} basePath="/design" projects={projects} />
}
