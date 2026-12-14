import { useTranslations } from 'next-intl'
import { Lockup } from '@/components/brand/lockup'
import { CONTACT, NAME, PROFILES } from '@/data/profile'
import { Link } from '@/i18n/navigation'

const LINK = 'inline-flex min-h-11 items-center underline decoration-line underline-offset-[0.3em] hover:decoration-fg'

/**
 * The foot of every page: thin, on ink in both themes. The small lockup, the
 * way round the page, where else he is, the address as text, and a way back
 * to the top. What he does and how to write to him are said just above, in
 * the closing band (components/site/cta-band.tsx).
 */
export function Footer() {
  const t = useTranslations('footer')
  const tNav = useTranslations('nav')
  const explore = [
    { label: tNav('work'), href: '/#work' },
    { label: tNav('about'), href: '/#about' },
    { label: tNav('contact'), href: '/#contact' },
  ]

  return (
    <footer data-ground="page" className="site-footer">
      <div className="page-column flex flex-col gap-x-10 gap-y-6 py-8 lg:flex-row lg:items-center">
        <Lockup size={28} label={NAME} />
        <nav aria-label={t('explore')}>
          <ul className="flex flex-wrap gap-x-6 text-small text-muted">
            {explore.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={LINK}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul aria-label={t('elsewhere')} className="flex flex-wrap gap-x-6 text-small text-muted">
          {PROFILES.map((profile) => (
            <li key={profile.name}>
              <a href={profile.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                {profile.name}
              </a>
            </li>
          ))}
        </ul>
        <p className="font-mono text-data text-fg lg:ml-auto">{CONTACT.email}</p>
      </div>
      <div className="border-t border-line">
        <div className="page-column flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
          <p className="text-small text-muted">
            © {new Date().getFullYear()} {NAME}
          </p>
          {/* Where the control that asks for less motion goes (phase 6). */}
          <div data-motion-control className="flex items-center gap-4">
            <a href="#top" className="footer-top">
              {t('top')}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
