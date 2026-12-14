'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { ALT, CANCELLED, LAYERS, SLIDE, STATES, THRESHOLD_LABEL } from '@/components/scene/studies/myfriends-emergency-sos-app/copy'
import { CELLS, COLUMNS, DROPS, lanePath, partsAt, PHONE, PILL, ROWS, STILL, THUMB, TICK_X, VIEW } from '@/components/scene/studies/myfriends-emergency-sos-app/story'
import type { Locale } from '@/i18n/routing'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`

/** A line that is drawn as far as the story says, from its start. */
const traced = (name: string) => ({ 'data-part': name, pathLength: 1, strokeDasharray: '1 2', style: { strokeDashoffset: still[name].dash, opacity: still[name].opacity } })

/**
 * Where each layer is named, in the room its lanes leave: the foreground timer
 * and the scheduled alarms over their lanes, past the first state they reach;
 * the background isolate in the pocket before the one state it reaches.
 */
const [FIRST, , LAST] = COLUMNS
const ROW_PLACES: readonly React.CSSProperties[] = [
  { left: percent(FIRST + 16, VIEW.w), bottom: percent(VIEW.h - ROWS[0] + 13, VIEW.h) },
  { right: percent(VIEW.w - LAST + 20, VIEW.w), top: percent(ROWS[1], VIEW.h) },
  { left: percent(FIRST + 16, VIEW.w), bottom: percent(VIEW.h - ROWS[2] + 13, VIEW.h) },
]
const ROW_CLASSES = ['scene-name sos-layer', 'scene-name scene-name-side sos-layer sos-layer-end', 'scene-name sos-layer']
/** How far under a phone its state is named. */
const STATE_GAP = 10
/** The threshold's label, under the pill at its tick. */
const MARK = { x: PILL.x + TICK_X, y: PILL.y + PILL.h / 2 + 8 }
/** The cancel stands clear under the middle of the slide, between it and the first layer's name. */
const CANCEL_AT = { x: PILL.x - 16, y: PILL.y + PILL.h / 2 + 22 }

/** A map pin, the location every alert carries. */
const PIN = 'M0 -17C6.6 -17 11 -12.4 11 -6.6C11 0.8 3.4 6.8 0 11C-3.4 6.8 -11 0.8 -11 -6.6C-11 -12.4 -6.6 -17 0 -17Z'
/** Two arcs each side of a phone that is ringing. */
const RINGS = ['M-35 -13a20 20 0 0 0 0 26', 'M-43 -20a30 30 0 0 0 0 40', 'M35 -13a20 20 0 0 1 0 26', 'M43 -20a30 30 0 0 1 0 40']

function Phone({ column }: { column: number }) {
  const { w, h, r } = PHONE
  return (
    <g {...drawn(`phone-${column}`)}>
      <g {...drawn(`ring-${column}`)}>
        {RINGS.map((d) => (
          <path key={d} d={d} className="sos-ring" />
        ))}
      </g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} className="scene-house" />
      <rect x={-w / 2 + 6} y={-h / 2 + 7} width={w - 12} height={h - 22} rx={6} className="scene-socket" />
      <g {...drawn(`phone-lit-${column}`)}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} className="scene-house-lit" />
        <rect x={-w / 2 + 6} y={-h / 2 + 7} width={w - 12} height={h - 22} rx={6} data-accent className="scene-ball" />
        <path d={PIN} transform="translate(0 -4)" className="scene-eye" />
        <circle cy={-10.5} r={3.6} data-accent className="scene-ball" />
      </g>
      <rect x={-6} y={h / 2 - 10} width={12} height={4} rx={2} className="scene-socket" />
    </g>
  )
}

function Slide() {
  const { w, h } = PILL
  return (
    <g {...drawn('pill')}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} className="scene-house" />
      <path {...traced('slide')} d={`M${-THUMB.reach} 0H${THUMB.reach}`} className="sos-slide" />
      <path d={`M${TICK_X} -13V13`} className="scene-shell-rule" />
      <g {...drawn('thumb')}>
        <circle r={THUMB.r} data-accent className="scene-ball" />
        <rect x={-8} y={-6} width={4.5} height={12} rx={2.25} className="scene-eye" />
        <rect x={3.5} y={-6} width={4.5} height={12} rx={2.25} className="scene-eye" />
      </g>
    </g>
  )
}

/**
 * MyFriends as a short story that plays over and over: a slide let go short
 * of its threshold sends nothing; slid past 80% it sends the alert down the
 * three layers of the notification system, each reaching the phone states it
 * covers, until all three phones ring; then one cancel takes every layer down
 * at once. story.ts is the story, lib/scene/engine.ts runs it. As rendered
 * here, and without JavaScript, every phone is ringing.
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
    <div ref={root} role="img" aria-label={ALT[locale]} data-name={name} data-scene="myfriends-emergency-sos-app" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <g {...drawn('map')}>
            {ROWS.map((_, layer) => (
              <path key={layer} d={lanePath(layer)} className="scene-track" />
            ))}
            {DROPS.map(({ x, top, bottom }) => (
              <path key={x} d={`M${x} ${top}V${bottom}`} className="scene-track" />
            ))}
            {CELLS.map(([layer, column]) => (
              <g key={`${layer}-${column}`} transform={`translate(${COLUMNS[column]} ${ROWS[layer]})`}>
                <circle r={11} className="scene-house" />
                <circle r={4} className="scene-socket" />
              </g>
            ))}
          </g>
          {ROWS.map((_, layer) => (
            <path key={layer} {...traced(`lane-${layer}`)} d={lanePath(layer)} className="scene-trail" />
          ))}
          {DROPS.map(({ x, top, bottom }, column) => (
            <path key={x} {...traced(`drop-${column}`)} d={`M${x} ${top}V${bottom}`} className="scene-trail" />
          ))}
          {CELLS.map(([layer, column]) => (
            <g key={`${layer}-${column}`} {...drawn(`cell-${layer}-${column}`)}>
              <circle r={11} data-accent className="scene-ball" />
              <circle r={4} className="scene-eye" />
            </g>
          ))}
          {COLUMNS.map((_, column) => (
            <Phone key={column} column={column} />
          ))}
          {ROWS.map((_, layer) => (
            <circle key={layer} {...drawn(`ball-${layer}`)} r={8} data-accent className="scene-ball" />
          ))}
          <Slide />
        </svg>
        <span className="sos-pill-text" {...set('pill-text', { left: percent(PILL.x, VIEW.w), top: percent(PILL.y, VIEW.h) })}>
          {SLIDE[locale]}
        </span>
        <span className="scene-name" {...set('mark', { left: percent(MARK.x, VIEW.w), top: percent(MARK.y, VIEW.h) })}>
          {THRESHOLD_LABEL}
        </span>
        <span className="scene-name sos-mark-lit" {...set('mark-lit', { left: percent(MARK.x, VIEW.w), top: percent(MARK.y, VIEW.h) })}>
          {THRESHOLD_LABEL}
        </span>
        {ROWS.map((_, layer) => (
          <span key={layer} className={ROW_CLASSES[layer]} {...set(`row-${layer}`, ROW_PLACES[layer])}>
            <span className="sos-long">{LAYERS[layer][locale]}</span>
            <span className="sos-short">{LAYERS[layer].short[locale]}</span>
          </span>
        ))}
        {COLUMNS.map((x, column) => (
          <span key={column} className="scene-name sos-state" {...set(`col-${column}`, { left: percent(x, VIEW.w), top: percent(PHONE.y + PHONE.h / 2 + STATE_GAP, VIEW.h) })}>
            {STATES[column][locale]}
          </span>
        ))}
        <span className="scene-count-chip" {...set('cancel', { left: percent(CANCEL_AT.x, VIEW.w), top: percent(CANCEL_AT.y, VIEW.h) })}>
          {CANCELLED}
        </span>
      </div>
    </div>
  )
}
