'use client'

import { animate, m, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react'
import { useEffect, useRef } from 'react'
import { FOLLOW } from '@/lib/motion/springs'
import { LIFT_REACH, MAX_LIFT, liftFor } from '@/lib/motion/wordmark'

const WORD = 'ikrar'
/** Where the pointer is said to be when there is none: far enough that no letter feels it. */
const AWAY = -1e6
/** The wave that runs through the word once, the first time the footer comes into view. */
const WAVE = { duration: 1.4, ease: [0.45, 0, 0.55, 1] } as const

type Letter = { centre: number; size: number }

/**
 * One letter. It rises by how near the pointer is to its centre, measured in
 * ems of the word, and follows on a spring. Its place is read from the layout
 * (offsetLeft, which a transform does not change), so a raised letter never
 * moves the reading of its neighbours.
 */
function Letter({ char, pointer }: { char: string; pointer: MotionValue<number> }) {
  const ref = useRef<HTMLSpanElement>(null)
  const place = useRef<Letter | null>(null)

  const target = useTransform(pointer, (x) => {
    const el = ref.current
    if (!el || x === AWAY) return 0
    if (!place.current) {
      const size = parseFloat(getComputedStyle(el).fontSize)
      place.current = { centre: el.offsetLeft + el.offsetWidth / 2, size }
    }
    const { centre, size } = place.current
    return -liftFor((x - centre) / size) * size
  })
  const y = useSpring(target, FOLLOW)
  // How far up it is, from 0 at rest to 1 at the full lift: the share of the accent in its colour.
  const lift = useTransform(y, (v) => {
    const size = place.current?.size
    return size ? Math.min(1, Math.max(0, -v / (MAX_LIFT * size))) : 0
  })

  // A resize moves every letter; the next pointer measures them again.
  useEffect(() => {
    const forget = () => {
      place.current = null
    }
    window.addEventListener('resize', forget)
    return () => window.removeEventListener('resize', forget)
  }, [])

  return (
    <m.span ref={ref} data-letter className="inline-block" style={{ y, '--lift': lift } as never}>
      {char}
    </m.span>
  )
}

/**
 * The footer wordmark: his first name, cut off at the foot of its field and
 * screened with dots (styles/globals.css). The letters under a mouse or pen
 * rise out of the field, showing what the field had cut off, warming to the
 * accent as they rise, and settle back as it moves on. A finger has no hover,
 * so on every screen a wave runs through the word once when the footer first
 * comes into view. A visitor who asks for less motion sees the word still.
 */
export function Wordmark() {
  const field = useRef<HTMLDivElement>(null)
  const pointer = useMotionValue(AWAY)
  const still = useReducedMotion()

  useEffect(() => {
    const el = field.current
    if (!el || still || typeof IntersectionObserver !== 'function') return
    let wave: ReturnType<typeof animate> | undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        const size = parseFloat(getComputedStyle(el.querySelector('[data-wordmark]') as Element).fontSize)
        const from = -LIFT_REACH * size
        const to = el.clientWidth + LIFT_REACH * size
        wave = animate(pointer, [from, to], { ...WAVE, onComplete: () => pointer.set(AWAY) })
      },
      { threshold: 0.6 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      wave?.stop()
    }
  }, [pointer, still])

  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    if (still || event.pointerType === 'touch') return
    const box = event.currentTarget.getBoundingClientRect()
    pointer.stop()
    pointer.set(event.clientX - box.left)
  }

  return (
    <div ref={field} className="wordmark-field relative" onPointerMove={follow} onPointerLeave={() => pointer.set(AWAY)}>
      <p data-wordmark aria-hidden="true" className="wordmark text-fg">
        {[...WORD].map((char, index) => (
          <Letter key={index} char={char} pointer={pointer} />
        ))}
      </p>
    </div>
  )
}
