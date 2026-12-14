import { useLocale, useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import { Sel } from '@/components/brand/sel'
import { HeroActions } from '@/components/landing/hero-actions'
import { HeroTitle } from '@/components/landing/hero-title'
import { TitleBlock } from '@/components/landing/title-block'
import { Action } from '@/components/sheet/action'
import { CV_PATH, getFacts, NAME, ROLE } from '@/data/profile'
import type { Locale } from '@/i18n/routing'

/** The place of a part among those that follow the headline in. */
const after = (place: number) => ({ '--place': place }) as CSSProperties

/**
 * The first section: who he is, the headline with its changing word, and the
 * two actions, with Sel large beside the headline (above it on a phone); then
 * the facts on a strip of the opposite ground. It is as tall as what it holds.
 */
export function Hero() {
  const t = useTranslations('hero')
  const locale = useLocale() as Locale

  return (
    <section id="intro">
      <div data-ground="page">
        <div className="hero page-column">
          <div className="hero-sel">
            {/* Its size is set by the stylesheet, from the size of the headline. */}
            <Sel size={128} enters followCursor idleBlink />
          </div>
          <p className="font-mono text-label uppercase text-muted">
            {NAME} · {ROLE}
          </p>
          <HeroTitle />
          <p className="hero-follow mt-5 text-h3 text-balance text-muted md:mt-6" style={after(0)}>
            {t('statementRest')}
          </p>
          <p className="hero-follow mt-3 max-w-[62ch] text-pretty text-muted md:mt-4" style={after(1)}>
            {t('sentence')}
          </p>
          <div className="hero-follow mt-5 md:mt-7" style={after(2)}>
            <HeroActions>
              <Action href="#work" variant="primary">
                {t('viewWork')}
              </Action>
              <Action href={CV_PATH} variant="secondary" external>
                {t('viewCv')}
              </Action>
            </HeroActions>
          </div>
        </div>
      </div>
      <div data-ground="contrast" data-sweep>
        <TitleBlock facts={getFacts(locale)} label={t('factsLabel')} />
      </div>
    </section>
  )
}
