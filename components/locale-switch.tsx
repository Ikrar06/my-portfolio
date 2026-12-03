'use client'

import { useLocale, useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

/**
 * A link to the current page in the other language.
 *
 * It is a plain anchor on purpose, so the browser makes a full request. The
 * address always carries the language prefix (`/en/...` too): that is what
 * lets the server remember the choice, after which it redirects English to
 * its unprefixed address. Routing this through the client router instead left
 * the address bar on `/en` when the unprefixed page had been visited before.
 */
export function LocaleSwitch() {
  const locale = useLocale() as Locale
  const pathname = usePathname()
  const t = useTranslations('locale')
  const target: Locale = locale === 'en' ? 'id' : 'en'
  const href = `/${target}${pathname === '/' ? '' : pathname}`

  return (
    <a
      href={href}
      hrefLang={target}
      lang={target}
      className="inline-flex min-h-11 min-w-11 items-center sm:min-h-14 justify-center hover:text-fg"
    >
      {target.toUpperCase()}
      <span className="sr-only">, {t('switchTo')}</span>
    </a>
  )
}
