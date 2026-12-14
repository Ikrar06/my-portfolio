import { useLocale, useTranslations } from 'next-intl'
import { ExplodedSystem } from '@/components/figure/exploded-system'
import { TitleBlock } from '@/components/landing/title-block'
import { plot } from '@/components/sheet/plot'
import { Action } from '@/components/sheet/action'
import { CV_PATH, getFacts, NAME } from '@/data/profile'
import type { Locale } from '@/i18n/routing'

/**
 * The first section: the statement across the whole column, the sentence and
 * the two actions with the system taken apart beside them, then the facts on a
 * strip of the opposite ground.
 */
export function Hero() {
  const t = useTranslations('hero')
  const locale = useLocale() as Locale

  return (
    <section id="intro">
      <div data-ground="page">
        <div className="hero-screen page-column flex flex-col justify-center gap-10 pb-[calc(var(--radius-card)+2.5rem)] pt-6 md:pt-10">
          <h1 className="text-display text-balance">
            <span className="sr-only">{NAME}: </span>
            <span className="block">{t('statementLead')}</span>{' '}
            <span className="block text-subtle" {...plot(1)}>{t('statementRest')}</span>
          </h1>
          <div className="grid items-start gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex flex-col gap-6">
              <p className="max-w-[62ch] text-muted text-pretty" {...plot(2)}>{t('sentence')}</p>
              <div className="flex flex-wrap gap-3" {...plot(3)}>
                <Action href="#work" variant="primary">
                  {t('viewWork')}
                </Action>
                <Action href={CV_PATH} variant="secondary" external>
                  {t('viewCv')}
                </Action>
              </div>
            </div>
            <ExplodedSystem />
          </div>
        </div>
      </div>
      <div data-ground="contrast" data-sweep>
        <TitleBlock facts={getFacts(locale)} label={t('factsLabel')} plotFrom={4} />
      </div>
    </section>
  )
}
