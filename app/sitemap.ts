import type { MetadataRoute } from 'next'
import { locales } from '@/i18n/routing'
import { loadProjectIndex } from '@/lib/content/paths'
import { alternatesFor } from '@/lib/seo'
import lastmod from '@/content/lastmod.json'

const SECTION = { projects: 'project', design: 'design' } as const
/** The day each page last changed, written by `npm run lastmod` from git. */
const DATES: Record<string, string> = lastmod.pages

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
      const lastModified: string | undefined = DATES[pathname]
      return { url: canonical, lastModified, changeFrequency, priority, alternates: { languages } }
    }),
  )
}
