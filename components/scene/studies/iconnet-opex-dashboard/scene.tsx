'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { ALT, FILES, LEGEND, MODULE, STATUS } from '@/components/scene/studies/iconnet-opex-dashboard/copy'
import { BAR_H, BAR_X, BARS, BATCH, CELL_H, CELLS, LABELS, PACKET, ROWS, SHEET, SHEET_ROWS, SHEET_RULE, TAG, TRACKS, VIEW } from '@/components/scene/studies/iconnet-opex-dashboard/layout'
import { partsAt, STILL } from '@/components/scene/studies/iconnet-opex-dashboard/story'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const over = (x: number) => ({ left: percent(x, VIEW.w), bottom: percent(VIEW.h - LABELS.over, VIEW.h) })
const pill = (w: number, h: number) => ({ x: -w / 2, y: -h / 2, width: w, height: h, rx: h / 2 })

/** A row of cells drawn round its own middle, the way the sheet and the batch both hold it. */
function Cells({ className }: { className: string }) {
  return (
    <g className={className}>
      {CELLS.map(({ x, w }) => (
        <rect key={x} x={x} y={-CELL_H / 2} width={w} height={CELL_H} rx={CELL_H / 2} />
      ))}
    </g>
  )
}

function Sheet() {
  const { w, h, r } = SHEET
  return (
    <g {...drawn('sheet')}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} className="scene-house" />
      <rect x={-40} y={SHEET_RULE - 4} width={80} height={8} rx={4} className="scene-house-lit" />
      {SHEET_ROWS.map((y, row) => (
        <g key={y} transform={`translate(0 ${y})`}>
          <Cells className="scene-socket" />
          <g {...drawn(`cells-${row}`)}>
            <Cells className="scene-house-lit" />
          </g>
        </g>
      ))}
    </g>
  )
}

function Batch() {
  const { x, y, w, h, r } = BATCH
  const frame = { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: r }
  return (
    <>
      <rect {...frame} className="iod-frame" />
      <rect {...frame} className="iod-frame iod-frame-lit" {...drawn('frame-lit')} />
      {ROWS.map((slot, row) => (
        <rect key={row} x={slot.x + TAG.x} y={slot.y - CELL_H / 2} width={TAG.w} height={CELL_H} rx={CELL_H / 2} className="scene-house" />
      ))}
    </>
  )
}

/** Each budget line: the budget as a pill, and the realisation sliding in from its start, inside it. */
function Chart() {
  return (
    <>
      <defs>
        {BARS.map(({ budget }, bar) => (
          <clipPath key={bar} id={`iod-budget-${bar}`}>
            <rect y={-BAR_H / 2} width={budget} height={BAR_H} rx={BAR_H / 2} />
          </clipPath>
        ))}
      </defs>
      {BARS.map(({ budget }, bar) => (
        <g key={bar} {...drawn(`bar-${bar}`)}>
          <rect y={-BAR_H / 2} width={budget} height={BAR_H} rx={BAR_H / 2} className="scene-house" />
          <g clipPath={`url(#iod-budget-${bar})`}>
            <rect {...drawn(`fill-${bar}`)} x={-budget} y={-BAR_H / 2} width={budget} height={BAR_H} rx={BAR_H / 2} className="scene-house-lit" />
          </g>
        </g>
      ))}
    </>
  )
}

function Moving() {
  return (
    <>
      {TRACKS.map((curve, row) => (
        <path key={row} data-part={`trail-${row}`} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[`trail-${row}`].dash, opacity: still[`trail-${row}`].opacity }} className="iod-trail" />
      ))}
      {ROWS.map((_, row) => (
        <g key={row}>
          <g {...drawn(`row-${row}`)}>
            <Cells className="scene-house-lit" />
            <g {...drawn(`lit-${row}`)}>
              <Cells className="scene-ball" />
            </g>
          </g>
          <rect {...drawn(`tag-${row}`)} {...pill(TAG.w, CELL_H)} className="scene-house-lit" />
        </g>
      ))}
      <rect {...drawn('scan')} {...pill(BATCH.w - 28, 4)} className="scene-ball" />
      {TRACKS.map((_, row) => (
        <rect key={row} {...drawn(`packet-${row}`)} {...pill(PACKET.w, PACKET.h)} className="scene-ball" />
      ))}
    </>
  )
}

/**
 * The ICONNET finance dashboard as a short story that plays over and over:
 * an uploaded sheet is read row by row into a batch that stays pending, each
 * row is joined with its master data, a review passes and confirms the batch,
 * and only then do the rows reach the OPEX chart, each in the budget line it
 * belongs to. story.ts is the story, lib/scene/engine.ts runs it. Every bar
 * is a made-up shape: no figure of the company's is shown.
 */
export function Scene({ name }: { name: string }) {
  const locale = useLocale() as Locale
  const legend = LEGEND[locale] ?? LEGEND.en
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
    <div ref={root} role="img" aria-label={ALT[locale] ?? ALT.en} data-scene="iconnet-opex-dashboard" data-name={name} className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <g {...drawn('map')}>
            {TRACKS.map((curve, row) => (
              <path key={row} d={pathOf(curve)} className="iod-track" />
            ))}
            <Batch />
            <Chart />
          </g>
          <Sheet />
          <Moving />
        </svg>
        <span className="iod-name" {...set('file', over(SHEET.x))}>
          {FILES}
        </span>
        <span className="iod-status" {...set('pending', over(BATCH.x))}>
          {STATUS.pending}
        </span>
        <span className="iod-status iod-status-done" data-accent {...set('confirmed', over(BATCH.x))}>
          <svg viewBox="-8 -8 16 16" className="iod-check" {...set('check')}>
            <path d="M-5 0.5l3.5 3.5 6.5-7.5" />
          </svg>
          {STATUS.confirmed}
        </span>
        <span className="iod-name" {...set('opex', over(BAR_X + BARS[2].budget / 2))}>
          {MODULE}
        </span>
        <span className="iod-legend" {...set('legend', { right: percent(VIEW.w - BAR_X - BARS[2].budget, VIEW.w), top: percent(LABELS.legend, VIEW.h) })}>
          <span className="iod-key">{legend.budget}</span>
          <span className="iod-key iod-key-lit">{legend.realised}</span>
        </span>
      </div>
    </div>
  )
}
