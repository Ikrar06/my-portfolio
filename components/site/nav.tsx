import { useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import { LocaleSwitch } from '@/components/locale-switch'
import { HeaderShell } from '@/components/site/header-shell'
import { HomeMark } from '@/components/site/home-mark'
import { NavSections } from '@/components/site/nav-sections'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { NAME } from '@/data/profile'
import { HOME_MARK } from '@/lib/brand/home-mark'

/**
 * Site navigation: the lockup, the three landing sections, language and theme.
 * It stays at the top of the window, on the page's own ground (styles/shell.css,
 * "The header").
 */
export function Nav() {
  const t = useTranslations('nav')

  return (
    <HeaderShell>
      <nav aria-label={t('label')} className="page-column flex flex-wrap items-center" style={{ '--home-sel': `${HOME_MARK.reach}px` } as CSSProperties}>
        <HomeMark label={NAME} />
        <NavSections labels={{ work: t('work'), about: t('about'), contact: t('contact') }} />
        <div className="flex items-center font-mono text-data text-muted">
          <LocaleSwitch />
          <ThemeToggle />
        </div>
      </nav>
    </HeaderShell>
  )
}
