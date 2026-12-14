import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import { getFileNameAliases } from './lib/content/paths'

const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

type Redirect = { source: string; destination: string; permanent: true }

/** Locale prefixes as they appear in URLs: English has none. */
const PREFIXES = ['', '/id'] as const
const SECTION = { projects: 'project', design: 'design' } as const

/** Pages of the old site that are now sections of the landing page. */
function retiredPageRedirects(): Redirect[] {
  return PREFIXES.flatMap((prefix) => [
    { source: `${prefix}/about`, destination: `${prefix || '/'}#about`, permanent: true },
    { source: `${prefix}/contact`, destination: `${prefix || '/'}#contact`, permanent: true },
    { source: `${prefix}/shots`, destination: `${prefix}/design`, permanent: true },
  ])
}

/** Old links used the content file name where it differed from the slug. */
async function fileNameAliasRedirects(): Promise<Redirect[]> {
  const aliases = await getFileNameAliases()
  return PREFIXES.flatMap((prefix) =>
    aliases.map(({ kind, alias, slug }) => ({
      source: `${prefix}/${SECTION[kind]}/${alias}`,
      destination: `${prefix}/${SECTION[kind]}/${slug}`,
      permanent: true as const,
    })),
  )
}

/** Files ending in .dev.tsx are routes under `next dev` only; a production build does not know them. */
const PAGE_EXTENSIONS = ['tsx', 'ts', 'jsx', 'js']
const isDev = process.env.NODE_ENV === 'development'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  pageExtensions: isDev ? ['dev.tsx', ...PAGE_EXTENSIONS] : PAGE_EXTENSIONS,
  experimental: {
    // One static 404 document for unmatched addresses; see app/global-not-found.tsx.
    globalNotFound: true,
  },
  async redirects() {
    return [...retiredPageRedirects(), ...(await fileNameAliasRedirects())]
  },
}

export default withNextIntl(nextConfig)
