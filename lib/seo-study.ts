import type { Locale } from '@/i18n/routing'
import type { ProjectMeta } from '@/lib/projects'
import { SITE_NAME, SITE_URL, localizedPath } from '@/lib/seo'

export type StudySection = 'project' | 'design'

/**
 * What a case study tells a search engine about itself: the work, who made
 * it, the language its text is in, and where it sits in the site.
 */
export function studyStructuredData(meta: ProjectMeta, section: StudySection, pageLocale: Locale, labels: { index: string }) {
  const address = (pathname: string) => `${SITE_URL}${localizedPath(pageLocale, pathname)}`
  const url = address(`/${section}/${meta.slug}`)

  const work = {
    '@type': 'CreativeWork' as const,
    name: meta.title,
    description: meta.summary,
    url,
    // The text may be the English one shown on an Indonesian page.
    inLanguage: meta.locale,
    dateCreated: String(meta.year),
    ...(meta.category ? { genre: meta.category } : {}),
    keywords: meta.tools.join(', '),
    author: { '@type': 'Person' as const, name: SITE_NAME, url: SITE_URL },
  }
  const crumbs = {
    '@type': 'BreadcrumbList' as const,
    itemListElement: [
      { name: SITE_NAME, item: address('/') },
      { name: labels.index, item: address(`/${section}`) },
      { name: meta.title, item: url },
    ].map((crumb, index) => ({ '@type': 'ListItem' as const, position: index + 1, ...crumb })),
  }

  return { '@context': 'https://schema.org', '@graph': [work, crumbs] as const }
}

/** The same, as text safe to place inside a script element: a title cannot close the element early. */
export function studyStructuredDataJson(...args: Parameters<typeof studyStructuredData>): string {
  return JSON.stringify(studyStructuredData(...args)).replace(/</g, '\\u003c')
}
