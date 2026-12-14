'use client'

import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useId, useRef, type CSSProperties } from 'react'
import { Brackets, Eyes, Star, Tick } from '@/components/brand/sel-shapes'
import { blink } from '@/lib/brand/blink'
import { SEL } from '@/lib/brand/sel-geometry'
import { followPointer } from '@/lib/motion/eye-follow'
import { ease, selTiming } from '@/lib/motion/tokens'
import { useCalm } from '@/lib/motion/calm'
import { FINE_POINTER, useMedia } from '@/lib/motion/use-media'

type SelProps = {
  /** What stands between the brackets: nothing before its turn, the star while running, the eyes at rest, a tick or a number once done. */
  content?: 'eyes' | 'running' | 'done' | 'empty' | number
  /** Height in CSS pixels. Not below 24. */
  size: number
  /** The brackets' colour. Left out, it follows the ground the mark stands on. */
  tone?: keyof typeof TONE
  /** The eyes follow a mouse or pen. */
  followCursor?: boolean
  /** The eyes blink now and then while nothing happens. */
  idleBlink?: boolean
  /** The eyes blink once each time this number changes. */
  blinks?: number
  /** A name for assistive technology. Without one the mark is decoration. */
  label?: string
}

const { bbox, axisX, axisY } = SEL
const [SOONEST, LATEST] = selTiming.blinkEvery
const TONE = {
  signal: { '--mark-bracket': 'var(--signal)' },
  ink: { '--mark-bracket': 'var(--ink)' },
  paper: { '--mark-bracket': 'var(--paper)' },
} as const
/** Grid units. One figure fills the space between the brackets; more are set smaller so the brackets need not move. */
const NUMBER_SIZE = { most: 88, line: 144 } as const

/** The content rises into place from under the edge, and leaves upwards, quicker than it came. */
const RISE = {
  initial: { y: bbox.h / 2, opacity: 0 },
  animate: { y: 0, opacity: 1, transition: { duration: selTiming.contentIn, ease: ease.out } },
  exit: { y: -bbox.h / 2, opacity: 0, transition: { duration: selTiming.contentOut, ease: ease.exit } },
}

/** The eyes do not travel; they fade, so a face never slides out of its own head. */
const FADE = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: selTiming.eyesOut } },
  exit: { opacity: 0, transition: { duration: selTiming.eyesOut } },
}

/** Blinks `lids` at random intervals while it is on screen and the tab is in front. */
function watchAndBlink(lids: SVGGElement): () => void {
  if (typeof IntersectionObserver !== 'function') return () => {}
  let timer: ReturnType<typeof setTimeout> | undefined
  let visible = false

  const wait = () => {
    clearTimeout(timer)
    if (!visible || document.hidden) return
    timer = setTimeout(() => {
      blink(lids)
      wait()
    }, (SOONEST + Math.random() * (LATEST - SOONEST)) * 1000)
  }
  const observer = new IntersectionObserver((entries) => {
    visible = entries.at(-1)?.isIntersecting ?? false
    wait()
  })
  observer.observe(lids)
  document.addEventListener('visibilitychange', wait)

  return () => {
    clearTimeout(timer)
    observer.disconnect()
    document.removeEventListener('visibilitychange', wait)
  }
}

/** The eyes, alive, for any drawing of Sel: the outer group looks around, the inner one blinks, so the two never fight over one transform. */
export function LivingEyes({ followCursor = false, idleBlink = false, blinks = 0 }: Pick<SelProps, 'followCursor' | 'idleBlink' | 'blinks'>) {
  const gaze = useRef<SVGGElement>(null)
  const lids = useRef<SVGGElement>(null)
  const calm = useCalm()
  const fine = useMedia(FINE_POINTER)
  const follows = followCursor && fine && !calm
  const idles = idleBlink && !calm

  useEffect(() => {
    const el = gaze.current
    // In a lockup the face is the mark, not the whole drawing with the wordmark beside it.
    const face = el?.closest('[data-face]') ?? el?.ownerSVGElement
    if (!follows || !el || !face) return
    return followPointer(face, (x, y) => {
      el.style.transform = `translate(${x}px, ${y}px)`
    })
  }, [follows])

  useEffect(() => {
    if (idles && lids.current) return watchAndBlink(lids.current)
  }, [idles])

  useEffect(() => {
    if (blinks > 0 && !calm && lids.current) blink(lids.current)
  }, [blinks, calm])

  return (
    <g ref={gaze}>
      <g ref={lids} className="sel-lids">
        <Eyes />
      </g>
    </g>
  )
}

function Numeral({ value }: { value: number }) {
  const size = Math.min(NUMBER_SIZE.most, NUMBER_SIZE.line / String(value).length)
  return (
    // Figures of Geist Mono are 0.71em tall: half of that below the axis stands them in the middle.
    <text x={axisX} y={axisY + size * 0.355} textAnchor="middle" fill="var(--mark-content, var(--fg))" className="font-mono font-semibold" style={{ fontSize: size }}>
      {value}
    </text>
  )
}

/**
 * Sel: a pair of square brackets with two eyes, the notebook cell that is the
 * site's mark and its mascot. Drawn from lib/brand/sel-geometry.ts.
 */
export function Sel({ content = 'eyes', size, tone, followCursor = false, idleBlink = false, blinks = 0, label }: SelProps) {
  const mask = useId()
  const style = tone ? (TONE[tone] as CSSProperties) : undefined

  return (
    <svg
      viewBox={`${bbox.x} ${bbox.y} ${bbox.w} ${bbox.h}`}
      width={(size * bbox.w) / bbox.h}
      height={size}
      style={style}
      className="shrink-0"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <defs>
        <clipPath id={mask}>
          <rect x={bbox.x} y={bbox.y} width={bbox.w} height={bbox.h} />
        </clipPath>
      </defs>
      <Brackets />
      <g clipPath={`url(#${mask})`}>
        <AnimatePresence mode="wait" initial={false}>
          <m.g key={content} {...(content === 'eyes' ? FADE : RISE)}>
            {content === 'eyes' ? <LivingEyes followCursor={followCursor} idleBlink={idleBlink} blinks={blinks} /> : null}
            {content === 'running' ? (
              <g className="sel-star">
                <Star />
              </g>
            ) : null}
            {content === 'done' ? <Tick /> : null}
            {typeof content === 'number' ? <Numeral value={content} /> : null}
          </m.g>
        </AnimatePresence>
      </g>
    </svg>
  )
}
