import { useTranslations } from 'next-intl'
import { LocaleSwitch } from '@/components/locale-switch'
import { Mark } from '@/components/site/mark'
import { NavSections } from '@/components/site/nav-sections'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { NAME } from '@/data/profile'
import { Link } from '@/i18n/navigation'

/**
 * Site navigation: name, the three landing sections, language and theme. It
 * stays at the top of the window as the page scrolls, on solid ground: one
 * row on a wide screen, and on a phone only the row of sections, the
 * name and the two switches scrolling away above it.
 */
export function Nav() {
  const t = useTranslations('nav')

  return (
    <header className="site-header sticky z-20 border-b border-line bg-bg [&_:focus-visible]:-outline-offset-2">
      <nav
        aria-label={t('label')}
        className="mx-auto flex max-w-[80rem] flex-wrap items-center gap-x-2 px-6 md:px-10"
      >
        <Link href="/" className="mr-auto inline-flex min-h-11 items-center gap-3 py-1.5 text-small font-medium tracking-[-0.01em] sm:min-h-14 sm:text-[0.9375rem]">
          <Mark className="size-8 shrink-0" />
          {NAME}
        </Link>
        <NavSections labels={{ work: t('work'), about: t('about'), contact: t('contact') }} />
        <div className="flex items-center font-mono text-data text-muted">
          <LocaleSwitch />
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
