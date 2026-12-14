'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { ALT, REVIEWS_COPY, STAMP_COPY, STATES, TABLE_STATES, TICKET } from '@/components/scene/studies/restaurant-management-system-api/copy'
import { GATE, LOCK, NODES, partsAt, SPUR, STEPS, STILL, TABLE, TRACK_IN, VIEW } from '@/components/scene/studies/restaurant-management-system-api/story'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`

/** Every stretch of track the order is seen to take, with the name its trail goes by. */
const TRAILS = [{ curve: TRACK_IN, name: 'trail-in' }, ...STEPS.map((curve, index) => ({ curve, name: `trail-${index}` }))]
/** The table seen from above: four chairs set on the diagonals, so the track comes in between two of them. */
const CHAIRS = [45, 135, 225, 315] as const
/** How far a state's name stands from its middle, and the table's word from the table's. */
const NAME_GAP = 26
const TABLE_WORD = 48
const LOCK_WORD = 24

function Chairs() {
  return CHAIRS.map((angle) => <rect key={angle} x={-10} y={-44} width={20} height={11} rx={5.5} transform={`rotate(${angle})`} />)
}

const SHACKLE = 'M-7 -2V-9a7 7 0 0 1 14 0V-2'
const LOCK_BODY = { x: -13, y: -4, width: 26, height: 21, rx: 7 } as const

/** A padlock round its middle, once unlit and once lit over it; the shackle lifts when it opens. */
function Lock() {
  return (
    <g {...drawn('lock')}>
      <g {...drawn('shackle')}>
        <path d={SHACKLE} className="rms-shackle" />
        <path {...drawn('shackle-lit')} d={SHACKLE} className="rms-shackle rms-shackle-lit" />
      </g>
      <rect {...LOCK_BODY} className="scene-house" />
      <rect {...drawn('lock-lit')} {...LOCK_BODY} className="scene-house-lit" />
      <circle cy={6} r={3} className="scene-socket" />
    </g>
  )
}

function State({ index }: { index: number }) {
  return (
    <g {...drawn(`state-${index}`)}>
      <rect x={-16} y={-16} width={32} height={32} rx={10} className="scene-house" />
      <rect {...drawn(`lit-${index}`)} x={-16} y={-16} width={32} height={32} rx={10} className="scene-house-lit" />
      <circle r={9} className="scene-socket" />
    </g>
  )
}

function Drawing() {
  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
      <g {...drawn('map')}>
        <path d={pathOf(SPUR)} className="scene-spur" />
        <path d={`M${NODES[NODES.length - 1].x} ${LOCK.y}H${LOCK.x}`} className="scene-spur" />
        {TRAILS.map(({ curve, name }) => (
          <path key={name} d={pathOf(curve)} className="scene-track" />
        ))}
      </g>
      {TRAILS.map(({ curve, name }) => (
        <path key={name} data-part={name} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[name].dash }} className="scene-trail" />
      ))}
      <g {...drawn('table')}>
        {/* The table is always there in ink; its chairs fill while it is OCCUPIED. */}
        <g className="scene-house">
          <Chairs />
        </g>
        <g {...drawn('table-lit')} className="scene-house-lit">
          <Chairs />
        </g>
        <circle r={28} className="scene-house-lit" />
        <circle r={13} className="scene-socket" />
      </g>
      {NODES.map((_, index) => (
        <State key={index} index={index} />
      ))}
      <Lock />
      <rect {...drawn('gate')} x={-17} y={-3.5} width={34} height={7} rx={3.5} className="scene-gate" />
      <g {...drawn('ball')}>
        <g {...drawn('ball-body')}>
          <circle r={10} data-accent className="scene-ball" />
          <rect x={-5} y={-3.2} width={2.8} height={6.4} rx={1.4} className="scene-eye" />
          <rect x={2.2} y={-3.2} width={2.8} height={6.4} rx={1.4} className="scene-eye" />
        </g>
      </g>
    </svg>
  )
}

/**
 * The restaurant API as a short story that plays over and over: an order is
 * placed at a table and walks the server's state machine one state at a time;
 * once it is CONFIRMED the table is OCCUPIED, a short cut to READY is turned
 * back at a gate, and at COMPLETED the table is AVAILABLE again. story.ts is
 * the story, lib/scene/engine.ts runs it. As rendered here, and without
 * JavaScript, the order is COMPLETED and the skip has been rejected.
 */
export function Scene({ name }: { name: string }) {
  const locale = useLocale() as Locale
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const { frame, lean, dispose } = drawParts(el, partsAt, STILL)
    const stop = playScene(el, { frame, lean, still: STILL }, null)
    return () => {
      stop()
      dispose()
    }
  }, [])

  return (
    <div ref={root} role="img" aria-label={ALT[locale]} data-scene="restaurant-management-system-api" data-name={name} className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <Drawing />
        <span className="rms-ticket" {...set('ticket', { right: percent(VIEW.w - (TABLE.x + 68), VIEW.w), bottom: percent(VIEW.h - (TABLE.y - 52), VIEW.h) })}>
          {TICKET}
        </span>
        {NODES.map(({ x, y }, index) => (
          <span key={index} className="scene-name rms-state" {...set(`name-${index}`, { right: percent(VIEW.w - (x - NAME_GAP), VIEW.w), top: percent(y, VIEW.h) })}>
            {STATES[index]}
          </span>
        ))}
        <span className="scene-name rms-table" {...set('table-free', { left: percent(TABLE.x, VIEW.w), top: percent(TABLE.y + TABLE_WORD, VIEW.h) })}>
          {TABLE_STATES.free}
        </span>
        <span className="scene-name rms-table" {...set('table-busy', { left: percent(TABLE.x, VIEW.w), top: percent(TABLE.y + TABLE_WORD, VIEW.h) })}>
          {TABLE_STATES.busy}
        </span>
        <span className="scene-name rms-side" {...set('name-lock', { left: percent(LOCK.x + LOCK_WORD, VIEW.w), top: percent(LOCK.y + 4, VIEW.h) })}>
          {REVIEWS_COPY[locale]}
        </span>
        <span className="scene-stamp rms-stamp" {...set('stamp', { left: percent(GATE.x + 26, VIEW.w), top: percent(GATE.y, VIEW.h) })}>
          {STAMP_COPY[locale]}
        </span>
      </div>
    </div>
  )
}
