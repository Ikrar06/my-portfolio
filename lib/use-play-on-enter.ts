import { useEffect, useRef, useState, type RefObject } from 'react'

/** How much of an element must be on screen before it plays. */
export const ENTER_RATIO = 0.35

/**
 * `shown`: complete, the state without JavaScript. `armed`: out of sight and
 * waiting. `entered`: on screen, playing once.
 */
export type PlayPhase = 'shown' | 'armed' | 'entered'

const prefersLessMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Tells an element when to play its entrance: once, the first time it scrolls
 * into view. An element already on screen when the page loads stays `shown`,
 * so nothing a person is looking at ever blanks; so does every element for a
 * person who asked for less motion, and wherever the browser cannot watch it.
 */
export function usePlayOnEnter<T extends HTMLElement>(): [RefObject<T | null>, PlayPhase] {
  const ref = useRef<T>(null)
  const [phase, setPhase] = useState<PlayPhase>('shown')

  useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver !== 'function' || prefersLessMotion()) return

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
          // The first report says whether the element can be hidden unseen.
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
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, phase]
}
