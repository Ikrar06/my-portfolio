import { CtaClose } from '@/components/site/cta-band'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { CaseStudy } from '@/components/case-study/case-study'
import { locales, type Locale } from '@/i18n/routing'
import { loadStudy } from '@/lib/content/study'
import { loadProjectIndex } from '@/lib/content/paths'
import { getProjectBySlug } from '@/lib/projects'
import { pageMetadata } from '@/lib/seo'
import { studyStructuredDataJson } from '@/lib/seo-study'

/** Unknown slugs are a 404 at the routing level, not an on-demand render. */
export const dynamicParams = false

export async function generateStaticParams() {
  const index = await loadProjectIndex()
  const slugs = index.filter((entry) => entry.kind === 'design').map((entry) => entry.slug)
  return locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({ params }: PageProps<'/[locale]/design/[slug]'>): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = rawLocale as Locale
  const project = await getProjectBySlug(locale, slug)
  if (!project || project.meta.projectType !== 'design') return {}

  return pageMetadata({
    locale,
    pathname: `/design/${project.meta.slug}`,
    title: project.meta.title,
    description: project.meta.summary,
    type: 'article',
  })
}

export default async function CaseStudyPage({ params }: PageProps<'/[locale]/design/[slug]'>) {
  const { locale: rawLocale, slug } = await params
  const locale = rawLocale as Locale
  setRequestLocale(locale)

  // A slug from the other section is not this page's.
  const study = await loadStudy(locale, slug, 'design')
  if (!study) notFound()

  const t = await getTranslations({ locale, namespace: 'pages' })

  return (
    <>
      {/* For search engines: the work, its author, its language and its place in the site. The text is escaped for a script element. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: studyStructuredDataJson(study.meta, 'design', locale, { index: t('designIndex') }) }}
      />
      <CaseStudy study={study} section="design" />
      <CtaClose />
    </>
  )
}
