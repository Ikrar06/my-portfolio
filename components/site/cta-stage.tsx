'use client'

import { useEffect, useRef } from 'react'
import { crowdStory } from '@/components/scene/crowd-story'
import { DOT, STAGE } from '@/data/crowd'
import { SEL } from '@/lib/brand/sel-geometry'
import { selTiming, sceneTiming } from '@/lib/motion/tokens'
import { FINE_POINTER, LESS_MOTION } from '@/lib/motion/use-media'
import { drawParts } from '@/lib/scene/draw'
import { frozenAt, playScene } from '@/lib/scene/engine'

const EM = 1 / SEL.bbox.h
const percent = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`

type Looker = { gaze: HTMLElement | SVGElement; units: 'em' | 'px'; x: number; y: number; gx: number; gy: number; wrote: string }

/**
 * The closing band's stage: a scene of its own (`scene`), what the band says,
 * and under them the big lockup, whose mark is the mascot. The lockup's story
 * (components/scene/crowd-story.ts) is the dot of the i hopping along the
 * word. On top of it, with a mouse or pen: the mark's eyes follow the pointer
 * over the band, and while "Write to me" is pointed at or focused they turn
 * to the button and stay there. The scene comes first so that on a phone it
 * stands over the words; on a wide screen it is set beside them. All but the
 * words and the buttons is decoration.
 */
export function CtaStage({ lockup, scene, children }: { lockup: React.ReactNode; scene: React.ReactNode; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const play = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const story = crowdStory()
    // Only the lockup's own parts: the scene beside the words is another story's.
    const drawn = drawParts(play.current ?? el, story.partsAt, story.still)
    const frozen = frozenAt(window.location.search)
    const still = frozen !== null || (window.matchMedia?.(LESS_MOTION).matches ?? false)
    const fine = !still && (window.matchMedia?.(FINE_POINTER).matches ?? false)

    // Updated in place: the state of a loop that runs every frame, and nothing outside sees it.
    const lookers: Looker[] = [...el.querySelectorAll<HTMLElement | SVGElement>('[data-gaze]')].map((gaze) => ({ gaze, units: gaze.dataset.gaze === 'px' ? 'px' : 'em', x: 0, y: 0, gx: 0, gy: 0, wrote: '' }))
    const pointer = { x: 0, y: 0, on: false }
    const button = { x: 0, y: 0, hot: false }
    const write = el.querySelector<HTMLElement>('[data-cta-write] a')

    const measure = () => {
      const frame = el.getBoundingClientRect()
      const middle = (box: DOMRect) => ({ x: box.left - frame.left + box.width / 2, y: box.top - frame.top + box.height / 2 })
      for (const looker of lookers) Object.assign(looker, middle(looker.gaze.getBoundingClientRect()))
      if (write) Object.assign(button, middle(write.getBoundingClientRect()))
    }

    let before = 0
    const frame = (t: number) => {
      drawn.frame(t)
      if (!fine) return
      const seconds = Math.min(Math.max(t - before, 0), sceneTiming.longestFrame)
      before = t
      const share = 1 - Math.exp(-selTiming.eyeFollowK * seconds)
      const to = button.hot ? button : pointer
      for (const looker of lookers) {
        const dx = to.x - looker.x
        const dy = to.y - looker.y
        const far = Math.hypot(dx, dy) || 1
        // The button holds the eyes fully. A pointer does from about a hand's width away; closer, they ease back to the middle.
        const pull = button.hot ? 1 : pointer.on ? Math.min(far / 120, 1) : 0
        looker.gx += ((dx / far) * pull - looker.gx) * share
        looker.gy += ((dy / far) * pull - looker.gy) * share
        const scale = looker.units === 'em' ? EM : 1
        const digits = looker.units === 'em' ? 4 : 2
        const gaze = `translate(${(looker.gx * selTiming.eyeFollowMax.x * scale).toFixed(digits)}${looker.units}, ${(looker.gy * selTiming.eyeFollowMax.y * scale).toFixed(digits)}${looker.units})`
        if (gaze === looker.wrote) continue
        looker.wrote = gaze
        looker.gaze.style.transform = gaze
      }
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const box = el.getBoundingClientRect()
      pointer.x = event.clientX - box.left
      pointer.y = event.clientY - box.top
      pointer.on = true
    }
    const onLeave = () => {
      pointer.on = false
    }
    const onHot = () => {
      button.hot = true
    }
    const onCold = () => {
      button.hot = write?.matches(':hover, :focus-visible') ?? false
    }
    const HOT = ['pointerenter', 'focus'] as const
    const COLD = ['pointerleave', 'blur'] as const

    let watch: ResizeObserver | null = null
    if (fine) {
      measure()
      watch = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
      watch?.observe(el)
      el.addEventListener('pointermove', onMove, { passive: true })
      el.addEventListener('pointerleave', onLeave)
      for (const type of HOT) write?.addEventListener(type, onHot)
      for (const type of COLD) write?.addEventListener(type, onCold)
    }
    // Out of sight until the band is in view, so nothing is seen to jump there.
    if (!still) drawn.frame(0)
    const stop = playScene(play.current ?? el, { frame, still: story.still }, null)

    return () => {
      stop()
      watch?.disconnect()
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      for (const type of HOT) write?.removeEventListener(type, onHot)
      for (const type of COLD) write?.removeEventListener(type, onCold)
      for (const looker of lookers) looker.gaze.style.transform = ''
      drawn.dispose()
    }
  }, [])

  return (
    <div ref={root} className="page-column cta-stage">
      <div className="cta-scene">{scene}</div>
      <div className="cta-copy">{children}</div>
      <div ref={play} data-scene="crowd" className="cta-play">
        {lockup}
        <div aria-hidden="true" className="cta-cast">
          <span data-part="dot" className="cta-dot" style={{ left: percent(DOT.x - DOT.size / 2, STAGE.width), top: percent(DOT.y - DOT.size / 2, STAGE.height), width: percent(DOT.size, STAGE.width) }}>
            <span data-part="dot-eyes" className="cta-dot-eyes">
              <i />
              <i />
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}
