import { useLocale, useTranslations } from 'next-intl'
import { GrowthFigure } from '@/components/figure/growth-figure'
import { Period } from '@/components/landing/period'
import { Section } from '@/components/landing/section'
import { Action } from '@/components/sheet/action'
import { OutArrow } from '@/components/sheet/arrow'
import type { Role } from '@/data/experience'
import type { Locale } from '@/i18n/routing'
import { localizedPath } from '@/lib/seo'

/** The teams he led, a card each, beside what one of them grew to, with a way into the design archive. */
export function Leadership({ roles }: { roles: readonly Role[] }) {
  const t = useTranslations('leadership')
  const tExperience = useTranslations('experience')
  const locale = useLocale() as Locale

  return (
    <Section id="leadership" title={t('title')} ground="raised">
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
        <div data-reveal className="lg:col-span-6">
          <GrowthFigure />
        </div>
        <div className="lg:col-span-6">
          <p data-reveal className="max-w-[52ch] text-fg text-pretty">{t('intro')}</p>
          <ul className="mt-8 grid gap-4">
            {roles.map((role) => (
              <li key={role.id} data-reveal data-ground="page" className="lead-card">
                <p className="role-period">
                  <Period role={role} locale={locale} present={tExperience('present')} />
                </p>
                <h3 className="mt-4 text-h3 text-balance">{role.title}</h3>
                <p className="mt-1 text-small text-muted">
                  {role.organisationUrl ? (
                    <a href={role.organisationUrl} target="_blank" rel="noopener noreferrer" className="role-out">
                      <span>{role.organisation}</span>
                      <OutArrow />
                    </a>
                  ) : (
                    role.organisation
                  )}
                </p>
                <p className="mt-4 max-w-[52ch] text-small text-muted text-pretty">{role.summary}</p>
              </li>
            ))}
          </ul>
          <p data-reveal className="mt-8">
            <Action href={localizedPath(locale, '/design')} variant="secondary">
              {t('archive')}
            </Action>
          </p>
        </div>
      </div>
    </Section>
  )
}
