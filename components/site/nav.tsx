import { useTranslations } from 'next-intl'
import { LocaleSwitch } from '@/components/locale-switch'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { Link } from '@/i18n/navigation'

const SECTIONS = ['work', 'about', 'contact'] as const

/** Site navigation: name, the three landing sections, language and theme. */
export function Nav() {
  const t = useTranslations('nav')

  return (
    <header className="border-b border-line">
      <nav aria-label={t('label')} className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
        <Link href="/" className="mr-auto py-3 font-mono text-sm">
          Ikrar Gempur Tirani
        </Link>
        <ul className="flex items-center gap-6 text-sm text-muted">
          {SECTIONS.map((section) => (
            <li key={section}>
              <Link href={`/#${section}`} className="inline-block py-3 hover:text-fg">
                {t(section)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 font-mono text-sm">
          <span className="inline-flex min-h-11 min-w-11 items-center justify-center">
            <LocaleSwitch />
          </span>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
