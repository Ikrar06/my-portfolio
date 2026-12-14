'use client'

import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useId, useRef, type CSSProperties } from 'react'
import { Brackets, Eyes, Star } from '@/components/brand/sel-shapes'
import { SEL } from '@/lib/brand/sel-geometry'
import { followPointer } from '@/lib/motion/eye-follow'
import { ease, selTiming } from '@/lib/motion/tokens'
import { FINE_POINTER, LESS_MOTION, useMedia } from '@/lib/motion/use-media'

type SelProps = {
  /** What stands between the brackets: nothing before its turn, the star while running, the eyes at rest, a number once done. */
  content?: 'eyes' | 'running' | 'empty' | number
  /** Height in CSS pixels. Not below 24. */
  size: number
  /** `open` holds the brackets apart, further than at rest. */
  pose?: 'rest' | 'open'
  /** Makes an entrance: it appears open, closes to rest with a small rebound and blinks once. CSS alone, so it never waits for the page's script. */
  enters?: boolean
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

const { bbox, eye, eyeBlinkH, axisX, axisY, openOffset } = SEL
const [SOONEST, LATEST] = selTiming.blinkEvery
/** `muted` is for a mark that is not the one in use: brackets and number in the ground's quiet text colour. */
const TONE = {
  signal: { '--mark-bracket': 'var(--signal)' },
  ink: { '--mark-bracket': 'var(--ink)' },
  paper: { '--mark-bracket': 'var(--paper)' },
  muted: { '--mark-bracket': 'var(--fg-muted)', '--mark-number': 'var(--fg-muted)' },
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

const SHUT = `scaleY(${eyeBlinkH / eye.h})`
const blink = (lids: SVGGElement) =>
  lids.animate?.([{ transform: 'none' }, { transform: SHUT }, { transform: 'none' }], { duration: selTiming.blink * 1000, easing: 'ease-in-out' })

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

/** The eyes: the outer group looks around, the inner one blinks, so the two never fight over one transform. */
function LivingEyes({ followCursor, idleBlink, blinks }: Required<Pick<SelProps, 'followCursor' | 'idleBlink' | 'blinks'>>) {
  const gaze = useRef<SVGGElement>(null)
  const lids = useRef<SVGGElement>(null)
  const calm = useMedia(LESS_MOTION)
  const fine = useMedia(FINE_POINTER)
  const follows = followCursor && fine && !calm
  const idles = idleBlink && !calm

  useEffect(() => {
    const el = gaze.current
    const face = el?.ownerSVGElement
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
    <text x={axisX} y={axisY + size * 0.355} textAnchor="middle" fill="var(--mark-number, var(--fg))" className="font-mono font-semibold" style={{ fontSize: size }}>
      {value}
    </text>
  )
}

/**
 * Sel: a pair of square brackets with two eyes, the notebook cell that is the
 * site's mark and its mascot. Drawn from lib/brand/sel-geometry.ts.
 */
export function Sel({ content = 'eyes', size, pose = 'rest', enters = false, tone, followCursor = false, idleBlink = false, blinks = 0, label }: SelProps) {
  const mask = useId()
  const style = { ...(tone ? TONE[tone] : {}), ...(pose === 'open' || enters ? { '--sel-open': `${openOffset}px` } : {}) } as CSSProperties

  return (
    <svg
      viewBox={`${bbox.x} ${bbox.y} ${bbox.w} ${bbox.h}`}
      width={(size * bbox.w) / bbox.h}
      height={size}
      style={style}
      data-pose={pose}
      className={enters ? 'sel sel-enters shrink-0' : 'sel shrink-0'}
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
            {typeof content === 'number' ? <Numeral value={content} /> : null}
          </m.g>
        </AnimatePresence>
      </g>
    </svg>
  )
}
