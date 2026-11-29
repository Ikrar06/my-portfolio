import { getTranslations } from 'next-intl/server'
import type { Locale } from '@/i18n/routing'
import { CARD_SIZE, CARD_TYPE, pageCard } from '@/lib/og-card'
import { getProjectBySlug } from '@/lib/projects'

export const alt = 'Case study'
export const size = CARD_SIZE
export const contentType = CARD_TYPE

/** The picture a shared link to this study shows: its own title, what kind of work it is, and the year. */
export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params
  const project = await getProjectBySlug(locale as Locale, slug)
  const t = await getTranslations({ locale: locale as Locale, namespace: 'pages' })
  if (!project || project.meta.projectType !== 'coding') return pageCard({ title: t('projectIndex'), kind: '' })
  return pageCard({ title: project.meta.title, kind: [project.meta.category, project.meta.year].filter(Boolean).join(' · ') })
}
