'use client'

import { useEffect, useRef, useState } from 'react'

/** How much of a figure must be on screen before it plays. */
export const ENTER_RATIO = 0.35

/**
 * `shown`: complete, the state without JavaScript. `armed`: out of sight, its
 * stepped parts hidden. `entered`: on screen, its parts arriving step by step.
 */
type Phase = 'shown' | 'armed' | 'entered'

type PlayedFigureProps = {
  className?: string
  children: React.ReactNode
}

const prefersLessMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A figure that plays its steps once, the first time it scrolls into view. A
 * figure already on screen when the page loads is left complete, so nothing a
 * person is looking at ever blanks; so is every figure for a person who asked
 * for less motion. The steps themselves are CSS (styles/globals.css, "Drawn
 * figures"), and hovering or focusing the entry replays them.
 */
export function PlayedFigure({ className, children }: PlayedFigureProps) {
  const ref = useRef<HTMLElement>(null)
  const [phase, setPhase] = useState<Phase>('shown')

  useEffect(() => {
    const figure = ref.current
    if (!figure || typeof IntersectionObserver !== 'function' || prefersLessMotion()) return

    let state: 'undecided' | 'armed' | 'settled' = 'undecided'
    const settle = () => {
      state = 'settled'
      observer.disconnect()
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const ratio = entries.at(-1)?.intersectionRatio ?? 0
        if (state === 'settled') return
        if (state === 'undecided') {
          // The first report says whether the figure can be hidden unseen.
          if (ratio > 0) return settle()
          state = 'armed'
          return setPhase('armed')
        }
        if (ratio >= ENTER_RATIO) {
          setPhase('entered')
          settle()
        }
      },
      { threshold: [0, ENTER_RATIO] },
    )
    observer.observe(figure)
    return () => observer.disconnect()
  }, [])

  return (
    <figure ref={ref} data-play={phase} className={['drawn-figure', className].filter(Boolean).join(' ')}>
      {children}
    </figure>
  )
}
