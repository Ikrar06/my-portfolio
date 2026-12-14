'use client'

import { useLocale } from 'next-intl'
import { useEffect, useId, useRef } from 'react'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'
import { COPY, FORMATS, ISLAND_NAME } from './copy'
import { DOTS, DROP, ISLAND, ISLAND_REACH, NAMES, RAIL, ROW, SEGMENT, SHEET, SHEET_ROWS, SHEETS, TO_MAP, VIEW } from './layout'
import { partsAt, STILL } from './story'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const placed = ({ x, y }: { x: number; y: number }) => ({ left: percent(x, VIEW.w), top: percent(y, VIEW.h) })

/** The ball's way, a stretch at a time, each with the trail it leaves. */
const WAYS = [
  { name: 'rail', curve: RAIL },
  { name: 'drop', curve: DROP },
  { name: 'map', curve: TO_MAP },
] as const

/** An export: four rows of a key and a value, once unread and once read over it, and the customer's row lit. */
function Sheet({ index }: { index: number }) {
  const { match, cells } = SHEETS[index]
  const body = <rect x={-SHEET.w / 2} y={-SHEET.h / 2} width={SHEET.w} height={SHEET.h} rx={SHEET.r} />
  return (
    <g {...drawn(`sheet-${index}`)}>
      <g className="scene-house">{body}</g>
      <g className="scene-house-lit" {...drawn(`sheet-lit-${index}`)}>
        {body}
      </g>
      <path d={`M-14 ${SHEET.rule}h28`} className="scene-shell-rule" />
      {SHEET_ROWS.map((y, row) => (
        <g key={y} className="scene-socket">
          <rect x={-15} y={y - 3} width={7} height={6} rx={2} />
          <rect x={-5} y={y - 3} width={cells[row]} height={6} rx={3} />
        </g>
      ))}
      <rect {...drawn(`match-${index}`)} x={-17} y={SHEET_ROWS[match] - 4} width={34} height={8} rx={4} data-accent className="scene-ball" />
    </g>
  )
}

/**
 * The ICONNET sales dashboard as a short story that plays over and over: six
 * iCRM exports stand apart; one customer's application ID runs through them
 * all and each file lines up its row for that customer; the six rows come down
 * into one customer row; and the customer rolls out onto a map of Sulawesi.
 * story.ts is the story, lib/scene/engine.ts runs it. As rendered here, and
 * without JavaScript, it has all happened. The rows and dots are placeholders:
 * no real customer is drawn.
 */
export function Scene({ name }: { name: string }) {
  const copy = COPY[useLocale() as Locale]
  const root = useRef<HTMLDivElement>(null)
  const reveal = `sales-reveal-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`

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
    <div ref={root} role="img" aria-label={copy.alt} data-name={name} data-scene="iconnet-sales-dashboard" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <g {...drawn('rails')}>
            {WAYS.map(({ name: way, curve }) => (
              <path key={way} d={pathOf(curve)} className="scene-track" />
            ))}
          </g>
          {WAYS.map(({ name: way, curve }) => (
            <path key={way} data-part={`trail-${way}`} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[`trail-${way}`].dash }} className="scene-trail" />
          ))}

          {/* The island, quiet; then lit from where the customer lands, outwards. It lies over the way in, so the trail ends at the coast. */}
          <clipPath id={reveal}>
            <circle {...drawn('island-lit')} r={ISLAND_REACH} />
          </clipPath>
          <path {...drawn('island')} d={ISLAND} className="scene-house" />
          <path d={ISLAND} clipPath={`url(#${reveal})`} className="scene-house-lit" />
          {DOTS.map((_, index) => (
            <circle key={index} {...drawn(`dot-${index}`)} r={4} className="scene-socket" />
          ))}

          <rect {...drawn('row')} x={-(ROW.to - ROW.from) / 2} y={-ROW.h / 2} width={ROW.to - ROW.from} height={ROW.h} rx={ROW.h / 2} className="scene-house" />
          <circle {...drawn('socket')} r={12} className="scene-socket" />
          {SHEETS.map((_, index) => (
            <rect key={index} {...drawn(`segment-${index}`)} x={-SEGMENT.w / 2} y={-SEGMENT.h / 2} width={SEGMENT.w} height={SEGMENT.h} rx={SEGMENT.r} className="scene-house-lit" />
          ))}

          {SHEETS.map((_, index) => (
            <Sheet key={index} index={index} />
          ))}
          {SHEETS.map((_, index) => (
            <rect key={index} {...drawn(`strip-${index}`)} x={-17} y={-4} width={34} height={8} rx={4} data-accent className="scene-ball" />
          ))}

          <g {...drawn('ball')}>
            <g {...drawn('ball-body')}>
              <circle r={9} data-accent className="scene-ball" />
              <rect x={-4.5} y={-3} width={2.6} height={6} rx={1.3} className="scene-eye" />
              <rect x={1.9} y={-3} width={2.6} height={6} rx={1.3} className="scene-eye" />
            </g>
          </g>
        </svg>
        <span className="scene-name" {...set('name-utf', placed(NAMES.utf))}>
          {FORMATS.utf}
        </span>
        <span className="scene-name" {...set('name-csv', placed(NAMES.csv))}>
          {FORMATS.csv}
        </span>
        <span className="scene-name" {...set('name-key', placed(NAMES.key))}>
          {copy.key}
        </span>
        <span className="scene-name" {...set('name-view', placed(NAMES.view))}>
          {copy.view}
        </span>
        <span className="scene-name" {...set('name-map', placed(NAMES.map))}>
          {ISLAND_NAME}
        </span>
      </div>
    </div>
  )
}
