import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { CaseStudy } from '@/components/case-study/case-study'
import { locales, type Locale } from '@/i18n/routing'
import { loadProjectIndex } from '@/lib/content/paths'
import { getProjectBySlug } from '@/lib/projects'
import { alternatesFor, OG_LOCALE } from '@/lib/seo'

export async function generateStaticParams() {
  const index = await loadProjectIndex()
  const slugs = index.filter((entry) => entry.kind === 'projects').map((entry) => entry.slug)
  return locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({ params }: PageProps<'/[locale]/project/[slug]'>): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = rawLocale as Locale
  const project = await getProjectBySlug(locale, slug)
  if (!project || project.meta.projectType !== 'coding') return {}

  const { title, summary } = project.meta
  const alternates = alternatesFor(`/project/${project.meta.slug}`, locale)
  return {
    title,
    description: summary,
    alternates,
    openGraph: { type: 'article', title, description: summary, url: alternates.canonical, locale: OG_LOCALE[locale] },
  }
}

export default async function CaseStudyPage({ params }: PageProps<'/[locale]/project/[slug]'>) {
  const { locale: rawLocale, slug } = await params
  const locale = rawLocale as Locale
  setRequestLocale(locale)

  const project = await getProjectBySlug(locale, slug)
  // A slug from the other section (a design slug under /project) is not this page's.
  if (!project || project.meta.projectType !== 'coding') notFound()

  return <CaseStudy meta={project.meta}>{project.content}</CaseStudy>
}
