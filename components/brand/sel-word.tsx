'use client'

import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useRef, useState } from 'react'
import { Bracket, Eyes } from '@/components/brand/sel-shapes'
import { SEL } from '@/lib/brand/sel-geometry'
import { dur, ease, selTiming, spring } from '@/lib/motion/tokens'
import type { WordTurn } from '@/lib/motion/use-word-cycle'

const { bbox, footLength, innerGap } = SEL
/** How far the eyes step aside as they go, in grid units (REDESIGN.md, 7.3). */
const ASIDE = 6

/** Widths in em, so they hold at every size of the headline. */
type Measure = { gap: number; words: readonly number[]; eyes: number }

/** Reads the space the first word gives the brackets, and how wide each word is. */
function measure(root: HTMLElement): Measure {
  const em = parseFloat(getComputedStyle(root).fontSize)
  const widthOf = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)].map((el) => el.getBoundingClientRect().width / em)
  const half = root.querySelector('.sel-word-half')?.getBoundingClientRect().width ?? 0
  return { gap: widthOf('.sel-word-gap')[0], words: widthOf('.sel-word-ruler > span'), eyes: ((half / footLength) * innerGap) / em }
}

/** One bracket on its own: the half of the mark up to the tips of its feet. */
function Half({ side }: { side: 'left' | 'right' }) {
  return (
    <svg viewBox={`${side === 'left' ? bbox.x : bbox.x + bbox.w - footLength} ${bbox.y} ${footLength} ${bbox.h}`} className="sel-word-half">
      <Bracket side={side} />
    </svg>
  )
}

const em = (value: number) => `${value}em`

/** The word waits for the brackets to set off, then rises from under the edge; it leaves upwards, quicker than it came. */
const WORD = {
  initial: { y: '110%' },
  animate: { y: '0%', transition: { duration: selTiming.contentIn, ease: ease.out, delay: selTiming.eyesOut + selTiming.bracketLead } },
  exit: { y: '-110%', transition: { duration: selTiming.contentOut, ease: ease.exit } },
}

/** The eyes come once the word has gone, and step aside as they fade for the next. */
const EYES = {
  initial: { opacity: 0, x: 0 },
  animate: { opacity: 1, x: 0, transition: { duration: selTiming.eyesOut, delay: selTiming.contentOut + dur.fast } },
  exit: { opacity: 0, x: -ASIDE, transition: { duration: selTiming.eyesOut } },
}

type SelWordProps = {
  words: readonly string[]
  turn: WordTurn
  /** How wide the widest word makes it, in em. Told when it has been measured. */
  onMeasure?: (widest: number) => void
}

/**
 * Sel with a word between its brackets, set in a line of text. The left
 * bracket stays where the line begins; the right one travels, and the word is
 * seen through a window that ends at it. As drawn by the server it holds the
 * first word, laid out as ordinary text: everything after that is moved with
 * transforms only, so nothing around it is ever laid out again.
 */
export function SelWord({ words, turn, onMeasure }: SelWordProps) {
  const root = useRef<HTMLSpanElement>(null)
  const [size, setSize] = useState<Measure | null>(null)

  useEffect(() => {
    let gone = false
    let observer: ResizeObserver | undefined
    const read = () => {
      if (gone || !root.current) return
      const next = measure(root.current)
      setSize(next)
      const brackets = (2 * footLength * next.eyes) / innerGap
      onMeasure?.(brackets + next.gap - next.words[0] + Math.max(...next.words))
    }
    const start = () => {
      read()
      const gap = root.current?.querySelector('.sel-word-gap')
      if (gone || !gap || typeof ResizeObserver !== 'function') return
      // The narrowest phones give the word less room (styles/hero.css), so a turned phone is read again.
      observer = new ResizeObserver(read)
      observer.observe(gap, { box: 'border-box' })
    }
    // Before the font is there the words have other widths.
    if (document.fonts) void document.fonts.ready.then(start)
    else start()
    return () => {
      gone = true
      observer?.disconnect()
    }
  }, [onMeasure])

  const showsEyes = turn.phase === 'eyes'
  const shift = size ? (showsEyes ? size.eyes - size.gap : size.words[turn.index] - size.words[0]) : 0
  // Opening, the bracket waits for the eyes to be gone and may overshoot. Closing, it waits for the
  // word to be nearly out and comes to rest without a rebound, which would press it against the eyes.
  const travel = showsEyes ? { ...spring.ui, delay: selTiming.contentOut - selTiming.bracketLead } : { ...spring.playful, delay: selTiming.eyesOut }

  return (
    <span ref={root} className="sel-word" data-turn={turn.phase}>
      <Half side="left" />
      <span className="sel-word-gap">
        {/* Holds the space of the first word; what is seen is drawn over it. */}
        <span className="invisible">{words[0]}</span>
        <m.span className="sel-word-window" initial={false} animate={{ x: em(shift) }} transition={travel}>
          <m.span className="sel-word-still" initial={false} animate={{ x: em(-shift) }} transition={travel}>
            <AnimatePresence initial={false}>
              {showsEyes ? null : (
                <m.span key={words[turn.index]} {...WORD} className="sel-word-text">
                  {words[turn.index]}
                </m.span>
              )}
            </AnimatePresence>
          </m.span>
        </m.span>
      </span>
      <m.span className="sel-word-right" initial={false} animate={{ x: em(shift) }} transition={travel}>
        <Half side="right" />
      </m.span>
      <svg viewBox={`${bbox.x} ${bbox.y} ${bbox.w} ${bbox.h}`} className="sel-word-eyes">
        <AnimatePresence initial={false}>
          {showsEyes ? (
            <m.g key="eyes" {...EYES}>
              <g className="sel-lids sel-word-lids">
                <Eyes />
              </g>
            </m.g>
          ) : null}
        </AnimatePresence>
      </svg>
      <span className="sel-word-ruler">
        {words.map((word) => (
          <span key={word}>{word}</span>
        ))}
      </span>
    </span>
  )
}
