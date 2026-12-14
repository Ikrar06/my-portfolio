'use client'

import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Bracket, Eyes } from '@/components/brand/sel-shapes'
import { blink } from '@/lib/brand/blink'
import { BLINK_AT, playGlance } from '@/lib/brand/glance'
import { SEL } from '@/lib/brand/sel-geometry'
import { dur, ease, selTiming, spring } from '@/lib/motion/tokens'
import { arrival, type WordTurn } from '@/lib/motion/use-word-cycle'

const { bbox, footLength, innerGap } = SEL
/** In em of the headline: as tall as a capital of Geist, with this much room on each side of a word. */
const CAP = 0.71
const PAD = 0.25
const UNIT = CAP / bbox.h
const HALF = footLength * UNIT
/** How far the eyes step aside as they go, in grid units (REDESIGN.md, 7.3). */
const ASIDE = 6

const em = (value: number) => `${value.toFixed(4)}em`
const SIZES = { '--sel-cap': em(CAP), '--sel-half': em(HALF), '--sel-pad': em(PAD) } as CSSProperties

/** One bracket on its own: the half of the mark up to the tips of its feet. */
function Half({ side }: { side: 'left' | 'right' }) {
  return (
    <svg viewBox={`${side === 'left' ? bbox.x : bbox.x + bbox.w - footLength} ${bbox.y} ${footLength} ${bbox.h}`} aria-hidden="true" className="sel-word-half">
      <Bracket side={side} />
    </svg>
  )
}

/** The word waits for the brackets to set off, then rises from under the edge; it leaves upwards, quicker than it came. */
const WORD = {
  initial: { y: '125%' },
  animate: { y: '0%', transition: { duration: selTiming.contentIn, ease: ease.out, delay: selTiming.eyesOut + selTiming.bracketLead } },
  exit: { y: '-125%', transition: { duration: selTiming.contentOut, ease: ease.exit } },
}

/** The eyes come once the word has gone, and step aside as they fade for the next. */
const EYES = {
  initial: { opacity: 0, x: 0 },
  animate: { opacity: 1, x: 0, transition: { duration: selTiming.eyesOut, delay: selTiming.contentOut + dur.fast } },
  exit: { opacity: 0, x: -ASIDE, transition: { duration: selTiming.eyesOut } },
}

/** The eyes' turn: they rest, look one way, then the other, ahead again, and blink (lib/brand/glance.ts). Always the same, whatever the pointer does. */
function useLivelyEyes({ index, phase, opening }: WordTurn & { opening: boolean }, running: boolean) {
  const gaze = useRef<SVGGElement>(null)

  useEffect(() => {
    const el = gaze.current
    if (!el || !running || phase !== 'eyes') return
    const start = arrival('eyes', opening)
    const stop = playGlance(el, index, start)
    const timer = setTimeout(() => {
      const lids = el.querySelector<SVGGElement>('.sel-lids')
      if (lids) blink(lids)
    }, (start + BLINK_AT) * 1000)
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [index, phase, opening, running])

  return gaze
}

type SelWordProps = {
  words: readonly string[]
  turn: WordTurn & { opening: boolean }
  /** Whether the turns are going on by themselves. */
  running: boolean
  paused: boolean
  /** What pressing it does, for assistive technology and as a tooltip. */
  label: string
  onToggle: () => void
  /** The pointer or the keyboard's focus came to rest on it, or left. */
  onHold: (by: 'pointer' | 'focus', holds: boolean) => void
  /** Called once the words have been measured, before which none can be shown. */
  onReady: () => void
}

/**
 * Sel in a line of text, with the eyes and the words taking turns between its
 * brackets; pressing it stops and starts the turns. The room for the widest
 * word is kept from the start. Inside it the left bracket stays and the right
 * one travels, and a word is seen through a window that ends at it: everything
 * moves with transforms, so nothing around it is ever laid out again.
 *
 * Without a script, and for a person who asked for less motion, the stylesheet
 * shows the first word between still brackets instead (styles/hero.css).
 */
export function SelWord({ words, turn, running, paused, label, onToggle, onHold, onReady }: SelWordProps) {
  const ruler = useRef<HTMLSpanElement>(null)
  const [widths, setWidths] = useState<readonly number[] | null>(null)
  const gaze = useLivelyEyes(turn, running)

  useEffect(() => {
    let gone = false
    const read = () => {
      if (gone || !ruler.current) return
      const size = parseFloat(getComputedStyle(ruler.current).fontSize)
      setWidths([...ruler.current.children].map((word) => word.getBoundingClientRect().width / size))
      onReady()
    }
    // Before the font is there the words have other widths.
    if (document.fonts) void document.fonts.ready.then(read)
    else read()
    return () => {
      gone = true
    }
  }, [onReady])

  const showsWord = turn.phase === 'word' && widths !== null
  const right = HALF + (showsWord ? 2 * PAD + widths[turn.index] : innerGap * UNIT)
  // Opening, the bracket waits for the eyes to be gone and may overshoot. Closing, it waits for the
  // word to be nearly out and comes to rest without a rebound, which would press it against the eyes.
  const travel = showsWord ? { ...spring.playful, delay: selTiming.eyesOut } : { ...spring.ui, delay: selTiming.contentOut - selTiming.bracketLead }

  return (
    <span className="sel-word" style={SIZES}>
      <span ref={ruler} aria-hidden="true" className="sel-word-ruler">
        {words.map((word) => (
          <span key={word}>{word}</span>
        ))}
      </span>
      <span aria-hidden="true" className="sel-word-calm">
        <Half side="left" />
        <span>{words[0]}</span>
        <Half side="right" />
      </span>
      <button
        type="button"
        className="sel-word-live"
        style={{ width: em(right + HALF) }}
        data-turn={turn.phase}
        data-paused={paused || undefined}
        aria-label={label}
        title={label}
        onClick={onToggle}
        onPointerEnter={(event) => event.pointerType !== 'touch' && onHold('pointer', true)}
        onPointerLeave={() => onHold('pointer', false)}
        onFocus={(event) => onHold('focus', event.currentTarget.matches(':focus-visible'))}
        onBlur={() => onHold('focus', false)}
      >
        <Half side="left" />
        <m.span aria-hidden="true" className="sel-word-window" initial={false} animate={{ x: em(right) }} transition={travel}>
          <m.span className="sel-word-still" initial={false} animate={{ x: em(-right) }} transition={travel}>
            <AnimatePresence initial={false}>
              {showsWord ? (
                <m.span key={words[turn.index]} {...WORD} className="sel-word-text">
                  {words[turn.index]}
                </m.span>
              ) : null}
            </AnimatePresence>
          </m.span>
        </m.span>
        <m.span className="sel-word-right" initial={false} animate={{ x: em(right) }} transition={travel}>
          <Half side="right" />
        </m.span>
        <svg viewBox={`${bbox.x} ${bbox.y} ${bbox.w} ${bbox.h}`} aria-hidden="true" className="sel-word-eyes">
          <g ref={gaze}>
            <AnimatePresence initial={false}>
              {showsWord ? null : (
                <m.g key="eyes" {...EYES}>
                  <g className="sel-lids">
                    <Eyes />
                  </g>
                </m.g>
              )}
            </AnimatePresence>
          </g>
        </svg>
      </button>
    </span>
  )
}
