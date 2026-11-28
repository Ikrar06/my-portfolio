'use client'

import { useLocale, useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

/** A link to the current page in the other language. */
export function LocaleSwitch() {
  const locale = useLocale() as Locale
  const pathname = usePathname()
  const t = useTranslations('locale')
  const target: Locale = locale === 'en' ? 'id' : 'en'

  return (
    <Link href={pathname} locale={target} hrefLang={target} lang={target}>
      {target.toUpperCase()}
      <span className="sr-only">, {t('switchTo')}</span>
    </Link>
  )
}
