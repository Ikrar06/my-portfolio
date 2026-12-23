'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { ALT, WORDS } from '@/components/scene/studies/sinora/copy'
import { BALL_R, BUTTON, EDGE, FLAG, LANES, LINE_DY, LINKS, MARGIN, NUMBER_X, PARAGRAPHS, QUOTE_X, ROWS, SHEET, VIEW, WAVE_W } from '@/components/scene/studies/sinora/layout'
import { partsAt, STILL } from '@/components/scene/studies/sinora/story'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const placed = (x: number, y: number) => ({ left: percent(x, VIEW.w), top: percent(y, VIEW.h) })
/** A name stands on the line `y`, from `x` on. */
const standing = (x: number, y: number) => ({ left: percent(x, VIEW.w), bottom: percent(VIEW.h - y, VIEW.h) })
/** The names over the transcript and the minutes stand on one line. */
const NAMES_Y = SHEET.y - 6

/** A line that is drawn from its start: of type, or a tie. */
function Line({ name, d, className }: { name: string; d: string; className: string }) {
  return <path data-part={name} d={d} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[name].dash, opacity: still[name].opacity }} className={className} />
}

/** The mark of a speaker, the same beside their line of the recording as beside their turns: a shape, not a colour. */
function Mark({ speaker }: { speaker: number }) {
  if (speaker === 0) return <circle r={6} className="scene-house-lit" />
  if (speaker === 1) return <circle r={4.6} className="sin-ring" />
  return <rect x={-5.5} y={-5.5} width={11} height={11} rx={2.5} className="scene-house-lit" />
}

/** The recording: one path for all its bars, fading at the edges it runs in and out by. */
function Recording() {
  const end = EDGE.from + EDGE.fade
  return (
    <>
      <defs>
        <linearGradient id="sin-fade" gradientUnits="userSpaceOnUse" x1={0} x2={VIEW.w}>
          <stop offset={EDGE.from / VIEW.w} stopColor="#fff" stopOpacity={0} />
          <stop offset={end / VIEW.w} stopColor="#fff" />
          <stop offset={1 - end / VIEW.w} stopColor="#fff" />
          <stop offset={1 - EDGE.from / VIEW.w} stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <mask id="sin-edges" maskUnits="userSpaceOnUse" x={0} y={0} width={VIEW.w} height={SHEET.y}>
          <rect width={VIEW.w} height={SHEET.y} fill="url(#sin-fade)" />
        </mask>
      </defs>
      <g mask="url(#sin-edges)">
        <path data-part="wave" d={still.wave.d} strokeWidth={WAVE_W} className="sin-wave" />
      </g>
      {LANES.map((lane, speaker) => (
        <g key={lane} {...drawn(`speaker-${speaker}`)}>
          <Mark speaker={speaker} />
        </g>
      ))}
    </>
  )
}

function Transcript() {
  return (
    <>
      {ROWS.map((row, index) => (
        <g key={row.y}>
          <g {...drawn(`mark-${index}`)}>
            <Mark speaker={row.speaker} />
          </g>
          <Line name={`row-${index}`} d={`M${row.x} ${row.y}H${row.to}`} className="sin-row" />
        </g>
      ))}
      {LINKS.map(({ row }, link) => (
        <Line key={row} name={`quote-${link}`} d={`M${ROWS[row].to} ${ROWS[row].y}H${QUOTE_X[link]}`} className="sin-row sin-row-lit" />
      ))}
    </>
  )
}

/** The sheet: what stands in the minutes for sure is drawn in full, and the paragraph with no quote only once it is confirmed. */
function Minutes() {
  const last = PARAGRAPHS.length - 1
  return (
    <>
      <rect {...drawn('sheet')} x={SHEET.x} y={SHEET.y} width={SHEET.w} height={SHEET.h} rx={SHEET.r} className="scene-house" />
      {PARAGRAPHS.map(({ y, lines }, index) =>
        lines.map(({ x, to }, line) => (
          <Line key={`${index}-${line}`} name={`line-${index}-${line}`} d={`M${x} ${y + LINE_DY[line]}H${to}`} className={index === last ? 'sin-line sin-line-unsure' : 'sin-line'} />
        )),
      )}
      <path {...drawn('sure')} d={PARAGRAPHS[last].lines.map(({ x, to }, line) => `M${x} ${PARAGRAPHS[last].y + LINE_DY[line]}H${to}`).join('')} className="sin-line" />
      <rect {...drawn('flag')} x={-FLAG.w / 2} y={-FLAG.h / 2} width={FLAG.w} height={FLAG.h} rx={FLAG.r} className="sin-flag" />
    </>
  )
}

/** The listener: the accent ball with its two eyes. */
function Ball() {
  return (
    <>
      <g {...drawn('ball')}>
        <circle r={BALL_R} data-accent className="scene-ball" />
      </g>
      <g {...drawn('eyes')}>
        <rect x={-5.1} y={-3.4} width={3} height={6.8} rx={1.5} className="scene-eye" />
        <rect x={2.1} y={-3.4} width={3} height={6.8} rx={1.5} className="scene-eye" />
      </g>
    </>
  )
}

/**
 * SINORA as a short story that plays over and over: a recording is heard,
 * told apart by speaker and typed out, the minutes are written with a tie from
 * each paragraph to its quote, and the one with no quote waits for a person.
 * story.ts is the story, lib/scene/engine.ts runs it.
 */
export function Scene({ name }: { name: string }) {
  const locale = useLocale() as Locale
  const words = WORDS[locale] ?? WORDS.en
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
    <div ref={root} role="img" aria-label={ALT[locale] ?? ALT.en} data-scene="sinora" data-name={name} className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <Recording />
          <Transcript />
          <Minutes />
          {LINKS.map(({ row, curve }, link) => (
            <Line key={row} name={`link-${link}`} d={pathOf(curve)} className="sin-link" />
          ))}
          <Ball />
        </svg>
        <span className="sin-name" {...set('recording', standing(MARGIN + 4, 36))}>
          {words.recording}
        </span>
        <span className="sin-name" {...set('transcript', standing(MARGIN + 4, NAMES_Y))}>
          {words.transcript}
        </span>
        <span className="sin-name" {...set('minutes', standing(SHEET.x + 4, NAMES_Y))}>
          {words.minutes}
        </span>
        {PARAGRAPHS.map(({ y }, index) => (
          <span key={y} className="sin-number" {...set(`number-${index}`, placed(NUMBER_X, y + LINE_DY[0]))}>
            {index + 1}
          </span>
        ))}
        <span className="sin-button" {...set('ask', placed(BUTTON.x, BUTTON.y))}>
          {words.confirm}
        </span>
        <span className="sin-button sin-button-done" {...set('confirmed', placed(BUTTON.x, BUTTON.y))}>
          <svg viewBox="-8 -8 16 16" className="sin-check">
            <Line name="check" d="M-5 0.5l3.5 3.5 6.5-7.5" className="sin-check-line" />
          </svg>
          {words.confirmed}
        </span>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <g {...drawn('pointer')}>
            <path d="M0 0V17.5L4.4 13.6L7.3 20.2L10.4 18.9L7.5 12.4H13.2Z" className="sin-pointer" />
          </g>
        </svg>
      </div>
    </div>
  )
}
