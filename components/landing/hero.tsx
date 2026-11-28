import { useLocale, useTranslations } from 'next-intl'
import { ExplodedSystem } from '@/components/figure/exploded-system'
import { TitleBlock } from '@/components/landing/title-block'
import { plot } from '@/components/sheet/plot'
import { Action } from '@/components/sheet/action'
import { Frame } from '@/components/sheet/frame'
import { CV_PATH, getFacts, NAME } from '@/data/profile'
import type { Locale } from '@/i18n/routing'

/**
 * The first viewport, laid out as a drawing sheet: the statement, a system
 * taken apart as figure zero, the two actions, and a title block along the
 * bottom edge.
 */
export function Hero() {
  const t = useTranslations('hero')
  const locale = useLocale() as Locale

  return (
    <section className="hero-screen mx-auto flex max-w-[80rem] flex-col px-6 pt-6 md:px-10 md:pt-5 lg:pb-6">
      <Frame className="flex flex-1 flex-col">
        <div className="grid flex-1 content-center items-center gap-x-10 gap-y-8 px-4 pb-5 pt-7 md:px-5 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex flex-col gap-5">
            <h1 className="text-display text-balance">
              <span className="sr-only">{NAME}: </span>
              <span className="block">{t('statementLead')}</span>{' '}
              <span className="block text-subtle" {...plot(1)}>{t('statementRest')}</span>
            </h1>
            <p className="max-w-[46ch] text-lead text-muted text-pretty" {...plot(2)}>{t('sentence')}</p>
            <div className="flex flex-wrap gap-3" {...plot(3)}>
              <Action href="#work" variant="primary">
                {t('viewWork')}
              </Action>
              <Action href={CV_PATH} variant="secondary" download>
                {t('downloadCv')}
              </Action>
            </div>
          </div>
          <ExplodedSystem />
        </div>
        <TitleBlock facts={getFacts(locale)} label={t('factsLabel')} plotFrom={4} />
      </Frame>
    </section>
  )
}
