import type { CSSProperties } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { SceneHold } from '@/components/scene/scene-hold'
import { Stage } from '@/components/scene/stage'

/** Instagram followers of GDG on Campus UNHAS at the start and end of his term. */
export const FOLLOWERS = { before: 2800, after: 4100 } as const

/**
 * Community growth as two plain bars with rounded ends, in proportion to the
 * follower counts at the start and end of the term. The second bar
 * is as tall as the first, with what was gained on top of it in the accent.
 * The bars are parts of the scene told over them
 * (components/scene/growth-story.ts); as the page is sent they stand whole.
 */
export function GrowthFigure() {
  const t = useTranslations('leadership.figure')
  const locale = useLocale()

  return (
    <figure data-holds aria-labelledby="growth-caption" className="growth">
      <Stage story="growth" input={{ ...FOLLOWERS, locale }}>
        <div role="img" aria-label={t('alt')} data-part="stage" className="growth-sheet" style={{ '--share': FOLLOWERS.before / FOLLOWERS.after } as CSSProperties}>
          <div className="growth-bars">
            <div className="growth-col">
              <span data-part="num-before" className="growth-num">
                {t('before')}
              </span>
              <span className="growth-track">
                <span data-part="fill-before" className="growth-fill" />
              </span>
            </div>
            <div className="growth-col">
              <span data-part="num-after" className="growth-num">
                {t('after')}
              </span>
              <span data-part="gain" className="growth-gain">
                <span data-part="eyes" className="growth-eyes">
                  <span data-part="lids">
                    <i />
                    <i />
                  </span>
                </span>
              </span>
              <span className="growth-track">
                <span data-part="fill-after" className="growth-fill" />
              </span>
            </div>
            <span data-part="level" className="growth-level" />
            <div className="growth-notes">
              <span data-part="change" className="growth-change">
                {t('change')}
              </span>
              <p data-part="record" data-record className="growth-record">
                <span>{t('recordLabel')}</span>
                <span>{t('recordValue')}</span>
              </p>
            </div>
          </div>
          <span data-part="rule" className="growth-rule" />
          <p className="growth-unit">{t('unit')}</p>
        </div>
      </Stage>
      <figcaption className="figure-foot">
        <span id="growth-caption" className="font-mono text-data text-muted">
          {t('caption')}
        </span>
        <SceneHold name={t('caption')} />
      </figcaption>
    </figure>
  )
}
