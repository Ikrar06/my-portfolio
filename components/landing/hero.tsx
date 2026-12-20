import { useLocale, useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import { HeroTitle } from '@/components/landing/hero-title'
import { TitleBlock } from '@/components/landing/title-block'
import { TrophyGlyph } from '@/components/landing/trophy'
import { Action } from '@/components/sheet/action'
import { Link } from '@/i18n/navigation'
import { CV_PATH, getFacts, NAME, ROLE } from '@/data/profile'
import type { Locale } from '@/i18n/routing'

/** The place of a part among those that follow the headline in. */
const after = (place: number) => ({ '--place': place }) as CSSProperties

/**
 * The first section: who he is, the headline, where Sel and the words take
 * turns, and the two actions; then the facts on a strip of the opposite
 * ground. Together with the header they fill the first screen.
 */
export function Hero() {
  const t = useTranslations('hero')
  const locale = useLocale() as Locale

  return (
    <section id="intro">
      <div data-ground="page" className="hero-ground">
        <div className="hero page-column">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-label uppercase text-muted">
              <span>{NAME}</span> <span className="rounded-full border border-fg px-2.5 py-0.5 text-fg">{ROLE}</span>
            </p>
            {/* The win, where it is seen first; it leads to the study of the work that won it. */}
            <Link href="/project/tabe-lontara" data-award className="award-badge award-link hero-award">
              <TrophyGlyph />
              {t('award')}
            </Link>
          </div>
          <HeroTitle />
          <p className="hero-follow hero-sub text-h3 text-balance text-muted" style={after(0)}>
            {t('statementRest')}
          </p>
          <p className="hero-follow hero-body max-w-[62ch] text-pretty text-muted" style={after(1)}>
            {t('sentence')}
          </p>
          <div className="hero-follow hero-actions flex flex-wrap gap-3" style={after(2)}>
            <Action href="#work" variant="primary">
              {t('viewWork')}
            </Action>
            <Action href={CV_PATH} variant="secondary" external>
              {t('viewCv')}
            </Action>
          </div>
        </div>
      </div>
      <div data-ground="contrast" data-sweep>
        <TitleBlock facts={getFacts(locale)} label={t('factsLabel')} />
      </div>
    </section>
  )
}
