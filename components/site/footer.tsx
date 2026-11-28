import { useTranslations } from 'next-intl'
import { Arrow } from '@/components/landing/work-entry'
import { Played } from '@/components/sheet/played'
import { CONTACT, CV_PATH, NAME, PROFILES } from '@/data/profile'
import { Link } from '@/i18n/navigation'

const LINK = 'inline-flex min-h-11 items-center underline decoration-line underline-offset-[0.3em] hover:decoration-fg'
const LABEL = 'font-mono text-label uppercase text-subtle'

/**
 * The page's close: who he is and how to reach him, the way round the site,
 * then his first name in the pixel face, as wide as the sheet and cut off at
 * its foot. The name is decoration, dissolving into dots like the figures, and
 * is hidden from assistive technology.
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
          <p className="max-w-[22ch] text-heading text-balance lg:col-span-4">{t('statement')}</p>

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
            <a href={`mailto:${CONTACT.email}`} className="group inline-flex min-h-11 items-center text-title text-accent-ink">
              <span className="underline decoration-line underline-offset-[0.2em] group-hover:decoration-accent-ink">{t('write')}</span>
              <Arrow className="ml-3 size-4" />
            </a>
            <p className="mt-1 font-mono text-data text-muted">{CONTACT.email}</p>
            <p className="mt-3 max-w-[36ch] text-small text-muted text-pretty">{t('writeNote')}</p>
            <p className="mt-3 border-t border-line pt-1 text-small text-fg">
              <a href={CV_PATH} download className={LINK}>
                {t('cv')}
              </a>
            </p>
          </div>
        </div>

        <Played className="wordmark-field mt-16 md:mt-24">
          <p data-wordmark aria-hidden="true" className="wordmark font-pixel text-fg">
            IKRAR
          </p>
        </Played>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[80rem] px-6 py-5 text-small text-muted md:px-10">
          © {new Date().getFullYear()} {NAME}
        </p>
      </div>
    </footer>
  )
}
