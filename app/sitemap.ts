import type { MetadataRoute } from 'next'
import { locales } from '@/i18n/routing'
import { loadProjectIndex } from '@/lib/content/paths'
import { alternatesFor } from '@/lib/seo'

const SECTION = { projects: 'project', design: 'design' } as const

type PageEntry = { pathname: string; changeFrequency: 'weekly' | 'monthly'; priority: number }

/** Every page once per language, each pointing at its translations. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const index = await loadProjectIndex()
  const pages: PageEntry[] = [
    { pathname: '/', changeFrequency: 'weekly', priority: 1 },
    { pathname: '/project', changeFrequency: 'weekly', priority: 0.8 },
    { pathname: '/design', changeFrequency: 'monthly', priority: 0.6 },
    ...index.map((entry) => ({
      pathname: `/${SECTION[entry.kind]}/${entry.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]

  return pages.flatMap(({ pathname, changeFrequency, priority }) =>
    locales.map((locale) => {
      const { canonical, languages } = alternatesFor(pathname, locale)
      return { url: canonical, changeFrequency, priority, alternates: { languages } }
    }),
  )
}
