import type { Metadata } from 'next'
import { locales, type Locale } from '@/i18n/routing'

const DEFAULT_SITE_URL = 'https://ikrar.dev'
const DEFAULT_LOCALE: Locale = 'en'

/** Public address of the site, without a trailing slash. */
export const SITE_URL: string = (process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_SITE_URL).replace(/\/+$/, '')

export const SITE_NAME = 'Ikrar Gempur Tirani'

/** Open Graph locale codes for each site language. */
export const OG_LOCALE: Record<Locale, string> = { en: 'en_US', id: 'id_ID' }

export type Alternates = {
  canonical: string
  languages: Record<Locale | 'x-default', string>
}

function assertPathname(pathname: string): void {
  if (!pathname.startsWith('/') || pathname.startsWith('//')) {
    throw new RangeError(`Expected a pathname starting with "/", received "${pathname}"`)
  }
}

/** The address of a page in a language. English has no prefix. */
export function localizedPath(locale: Locale, pathname: string): string {
  assertPathname(pathname)
  if (locale === DEFAULT_LOCALE) return pathname
  return pathname === '/' ? `/${locale}` : `/${locale}${pathname}`
}

/** Canonical and per-language addresses for a page, as absolute URLs. */
export function alternatesFor(pathname: string, locale: Locale = DEFAULT_LOCALE): Alternates {
  const absolute = (target: Locale) => `${SITE_URL}${localizedPath(target, pathname)}`
  const languages = Object.fromEntries(locales.map((target) => [target, absolute(target)])) as Record<Locale, string>

  return {
    canonical: absolute(locale),
    languages: { ...languages, 'x-default': absolute(DEFAULT_LOCALE) },
  }
}

export type PageMetadataInput = {
  locale: Locale
  /** Address of the page without a language prefix, for example `/project/x`. */
  pathname: string
  title: string
  description: string
  type?: 'website' | 'article'
}

/** Search results show about this much of a description; the rest is cut off mid-word. */
const SEARCH_DESCRIPTION_LIMIT = 160

/** A description short enough to be shown whole in search results, cut at a word. */
function forSearch(description: string): string {
  if (description.length <= SEARCH_DESCRIPTION_LIMIT) return description
  const head = description.slice(0, SEARCH_DESCRIPTION_LIMIT - 1)
  const cut = head.slice(0, head.lastIndexOf(' ')).replace(/[\s,;:.]+$/, '')
  return `${cut}…`
}

/**
 * Metadata every page owes: its own canonical address, its translations, and
 * a social preview that describes this page rather than the home page. The
 * preview's picture comes from the `opengraph-image` file beside each page.
 */
export function pageMetadata({ locale, pathname, title, description, type = 'website' }: PageMetadataInput): Metadata {
  const alternates = alternatesFor(pathname, locale)

  return {
    title,
    description: forSearch(description),
    alternates,
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      title,
      description,
      url: alternates.canonical,
    },
    twitter: { card: 'summary_large_image', title, description },
  }
}
