'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { SelWord } from '@/components/brand/sel-word'
import { NAME } from '@/data/profile'
import type { Locale } from '@/i18n/routing'
import { HERO_WORDS, titleParts } from '@/lib/brand/hero-title'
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

/** The line a part of the headline rises with, on a phone and on a wider window. */
const line = (narrow: number, wide = narrow) => ({ '--line-narrow': narrow, '--line-wide': wide }) as CSSProperties

/**
 * The headline. One word of it stands between the brackets of Sel and takes
 * turns with others, on a line of its own, so no word can move the rest. What
 * moves is hidden from assistive technology, which is given the sentence as it
 * is written. The button beside it stops the words and starts them again.
 */
export function HeroTitle() {
  const t = useTranslations('hero')
  const locale = useLocale() as Locale
  const slot = useRef<HTMLSpanElement>(null)
  const calm = useMedia(LESS_MOTION)
  const watched = useWatched(slot)
  const [paused, setPaused] = useState(false)
  const [pointed, setPointed] = useState(false)
  const [focused, setFocused] = useState(false)
  const [widest, setWidest] = useState<number | null>(null)
  const turn = useWordCycle(HERO_WORDS.length, widest !== null && watched && !calm && !paused && !pointed && !focused)

  const { before, after } = titleParts(t('statementLead'), locale)
  const onMeasure = useCallback((em: number) => setWidest(em), [])

  return (
    <div className="hero-title text-display">
      <h1>
        <span className="sr-only">
          {NAME}: {t('statementLead')}
        </span>
        <span aria-hidden="true" data-title>
          <span className="rise-mask" style={line(0)}>
            <span className="rise">{before}</span>
          </span>
          <span
            ref={slot}
            className="hero-slot"
            onPointerEnter={(event) => setPointed(event.pointerType !== 'touch')}
            onPointerLeave={() => setPointed(false)}
          >
            <span className="rise-mask" style={line(1)}>
              <span className="rise">
                <SelWord words={HERO_WORDS} turn={calm ? { index: 0, phase: 'word' } : turn} onMeasure={onMeasure} />
              </span>
            </span>
          </span>
          {after.map((run) => [
            <span key={run.text} className="rise-mask" style={line(run.narrow, run.wide)}>
              <span className="rise">{run.text}</span>
            </span>,
            ' ',
          ])}
        </span>
      </h1>
      {widest !== null && !calm ? (
        <button
          type="button"
          className="hero-pause"
          style={{ '--widest': `${widest}em` } as CSSProperties}
          aria-label={paused ? t('playWords') : t('pauseWords')}
          onClick={() => {
            setPaused(!paused)
            // Asked to play, it plays, though the button still holds the focus.
            setFocused(false)
          }}
          onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible'))}
          onBlur={() => setFocused(false)}
        >
          <svg viewBox="0 0 16 16" width={16} height={16} aria-hidden="true" fill="currentColor">
            {paused ? <path d="M4 2.5v11a1 1 0 0 0 1.5.87l9-5.5a1 1 0 0 0 0-1.74l-9-5.5A1 1 0 0 0 4 2.5Z" /> : <path d="M3 3a1 1 0 0 1 1-1h1.5a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM9.5 3a1 1 0 0 1 1-1H12a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1Z" />}
          </svg>
        </button>
      ) : null}
    </div>
  )
}
