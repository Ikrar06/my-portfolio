import { useTranslations } from 'next-intl'
import { Action } from '@/components/sheet/action'
import { CONTACT, CV_PATH, NAME, PROFILES } from '@/data/profile'
import { Link } from '@/i18n/navigation'

const LINK = 'inline-flex min-h-11 items-center underline decoration-line underline-offset-[0.3em] hover:decoration-fg'
const LABEL = 'font-mono text-label uppercase text-subtle'

/**
 * The page's close: who he is and how to reach him, the way round the site,
 * then his first name, heavy and tightly set, as wide as the sheet and cut off
 * at its foot. The name is decoration, screened with dots like the figures'
 * shading, and is hidden from assistive technology.
 */
export function Footer() {
  const t = useTranslations('footer')
  const tNav = useTranslations('nav')
  const explore = [
    { label: tNav('work'), href: '/#work' },
    { label: tNav('about'), href: '/#about' },
    { label: tNav('contact'), href: '/#contact' },
    { label: t('allWork'), href: '/project' },
    { label: t('designArchive'), href: '/design' },
  ]

  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[80rem] px-6 pt-16 md:px-10 md:pt-24">
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
          <p className="max-w-[20ch] text-title text-balance lg:col-span-4">{t('statement')}</p>

          <nav aria-label={t('explore')} className="lg:col-span-2">
            <p aria-hidden="true" className={LABEL}>
              {t('explore')}
            </p>
            <ul className="mt-2 text-small text-muted">
              {explore.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={LINK}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-2">
            <p id="footer-elsewhere" className={LABEL}>
              {t('elsewhere')}
            </p>
            <ul aria-labelledby="footer-elsewhere" className="mt-2 text-small text-muted">
              {PROFILES.map((profile) => (
                <li key={profile.name}>
                  <a href={profile.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {profile.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <p className="flex flex-wrap gap-3">
              <Action href={`mailto:${CONTACT.email}`} variant="primary">
                {t('write')}
              </Action>
              <Action href={CV_PATH} variant="secondary" external>
                {t('cv')}
              </Action>
            </p>
            <p className="mt-4 font-mono text-data text-fg">{CONTACT.email}</p>
            <p className="mt-2 max-w-[36ch] text-small text-muted text-pretty">{t('writeNote')}</p>
          </div>
        </div>

      </div>
      {/* Outside the padded column, so the word runs the full width of the sheet. */}
      <div className="mx-auto mt-16 max-w-[80rem] px-6 md:mt-20 md:px-10">
        <div className="wordmark-field">
          <p data-wordmark aria-hidden="true" className="wordmark text-fg">
            ikrar
          </p>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[80rem] px-6 py-5 text-small text-muted md:px-10">
          © {new Date().getFullYear()} {NAME}
        </p>
      </div>
    </footer>
  )
}
