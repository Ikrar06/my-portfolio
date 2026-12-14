'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { SelWord } from '@/components/brand/sel-word'
import { NAME } from '@/data/profile'
import type { Locale } from '@/i18n/routing'
import { FIRST_LINE, HERO_WORDS, titleParts } from '@/lib/brand/hero-title'
import { LESS_MOTION, useMedia } from '@/lib/motion/use-media'
import { useWordCycle } from '@/lib/motion/use-word-cycle'

/** Whether `ref` is on screen in a tab that is in front. */
function useWatched(ref: React.RefObject<Element | null>): boolean {
  const [watched, setWatched] = useState(false)

  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver !== 'function') return
    let onScreen = false
    const tell = () => setWatched(onScreen && !document.hidden)
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries.at(-1)?.isIntersecting ?? false
      tell()
    })
    observer.observe(ref.current)
    document.addEventListener('visibilitychange', tell)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', tell)
    }
  }, [ref])

  return watched
}

/** The place of a part in the order in which the lines rise, on a phone and on a wider window. */
const line = (narrow: number, wide = narrow) => ({ '--line-narrow': narrow, '--line-wide': wide }) as CSSProperties

const FREE = { pointer: false, focus: false }

/**
 * The headline. One word of it stands between the brackets of Sel and takes
 * turns with Sel's eyes and with other words. The brackets have the end of
 * their line to themselves, so no word can move the rest. Assistive technology
 * is given the sentence as it is written, and the brackets as a button that
 * stops the turns and starts them again.
 */
export function HeroTitle() {
  const t = useTranslations('hero')
  const locale = useLocale() as Locale
  const name = useId()
  const title = useRef<HTMLHeadingElement>(null)
  const calm = useMedia(LESS_MOTION)
  const watched = useWatched(title)
  const [ready, setReady] = useState(false)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(FREE)
  const running = ready && watched && !calm && !paused && !held.pointer && !held.focus
  const turn = useWordCycle(HERO_WORDS.length, running)

  const { before, after } = titleParts(t('statementLead'), locale)
  const onReady = useCallback(() => setReady(true), [])

  return (
    <div className="hero-title text-display">
      <h1 ref={title} aria-labelledby={name} style={{ '--first-line': FIRST_LINE[locale] } as CSSProperties}>
        <span id={name} className="sr-only">
          {NAME}: {t('statementLead')}
        </span>
        <span className="block">
          <span aria-hidden="true" className="rise-mask" style={line(0)}>
            <span className="rise">{before}</span>
          </span>{' '}
          <span className="rise-mask rise-open" style={line(1)}>
            <span className="rise">
              <SelWord
                words={HERO_WORDS}
                turn={turn}
                running={running}
                paused={paused}
                label={paused ? t('playWords') : t('pauseWords')}
                onReady={onReady}
                onHold={(by, holds) => setHeld((now) => ({ ...now, [by]: holds }))}
                onToggle={() => {
                  setPaused(!paused)
                  // Asked to go on, it goes on, though the pointer or the focus is still there.
                  setHeld(FREE)
                }}
              />
            </span>
          </span>
        </span>
        <span aria-hidden="true">
          {after.map((run, index) => [
            // From laptop width up the lines always break in the same places, however short the window makes the headline.
            index > 0 && run.wide > after[index - 1].wide ? <br key={`${run.text}-break`} className="max-lg:hidden" /> : null,
            <span key={run.text} className="rise-mask" style={line(run.narrow, run.wide)}>
              <span className="rise">{run.text}</span>
            </span>,
            ' ',
          ])}
        </span>
      </h1>
    </div>
  )
}
