import { Period } from '@/components/landing/period'
import { useLocale, useTranslations } from 'next-intl'
import { GrowthFigure } from '@/components/figure/growth-figure'
import { Section } from '@/components/landing/section'
import { Action } from '@/components/sheet/action'
import type { Role } from '@/data/experience'
import type { Locale } from '@/i18n/routing'
import { localizedPath } from '@/lib/seo'

/** The teams he led and the design work from those years, with a way into the archive. */
export function Leadership({ roles }: { roles: readonly Role[] }) {
  const t = useTranslations('leadership')
  const tExperience = useTranslations('experience')
  const locale = useLocale() as Locale

  return (
    <Section id="leadership" title={t('title')}>
      <div data-figure-scope className="grid gap-x-10 gap-y-8 border-t border-line pt-10 lg:grid-cols-12">
        <div className="self-start lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:col-span-7">
          <GrowthFigure number="FIG. 04" />
        </div>
        <div className="lg:col-span-5">
          <p data-reveal className="max-w-[52ch] text-muted text-pretty">{t('intro')}</p>
          <ul className="mt-6">
            {roles.map((role) => (
              <li key={role.id} data-reveal className="border-t border-line py-5">
                <h3 className="text-heading text-balance">{role.title}</h3>
                <p className="mt-1 text-small text-muted">{role.organisation}</p>
                <p className="mt-1 font-mono text-data text-subtle">
                  <Period role={role} locale={locale} present={tExperience('present')} />
                </p>
                <p className="mt-3 max-w-[52ch] text-small text-muted text-pretty">{role.summary}</p>
              </li>
            ))}
          </ul>
          <p data-reveal className="border-t border-line pt-6">
            <Action href={localizedPath(locale, '/design')} variant="secondary">
              {t('archive')}
            </Action>
          </p>
        </div>
      </div>
    </Section>
  )
}
