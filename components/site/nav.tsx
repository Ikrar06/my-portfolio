import { useTranslations } from 'next-intl'
import { LocaleSwitch } from '@/components/locale-switch'
import { Mark } from '@/components/site/mark'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { NAME } from '@/data/profile'
import { Link } from '@/i18n/navigation'

const SECTIONS = ['work', 'about', 'contact'] as const

/** Site navigation: name, the three landing sections, language and theme. */
export function Nav() {
  const t = useTranslations('nav')

  return (
    <header className="border-b border-line [&_:focus-visible]:-outline-offset-2">
      <nav
        aria-label={t('label')}
        className="mx-auto flex max-w-[80rem] flex-wrap items-center gap-x-2 px-6 md:px-10"
      >
        <Link href="/" className="mr-auto inline-flex min-h-11 items-center gap-3 py-2.5 text-[0.9375rem] font-medium">
          <Mark className="size-5 shrink-0" />
          {NAME}
        </Link>
        <ul className="order-last flex w-full items-center gap-1 border-t border-line text-[0.9375rem] text-muted sm:order-none sm:w-auto sm:border-t-0">
          {SECTIONS.map((section) => (
            <li key={section}>
              <Link
                href={`/#${section}`}
                className="inline-flex min-h-11 min-w-11 items-center px-3 hover:text-fg sm:px-4"
              >
                {t(section)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center font-mono text-data text-muted">
          <LocaleSwitch />
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
