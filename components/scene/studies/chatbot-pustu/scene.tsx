'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { COPY, WORDS } from '@/components/scene/studies/chatbot-pustu/copy'
import { BUBBLE, partsAt, RADIUS, RECORD, ROWS, SLOT, STAGE_Y, STAGES, stageX, STILL, TRACKS, VIEW, WORD_X } from '@/components/scene/studies/chatbot-pustu/story'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const place = (x: number, y: number) => ({ left: percent(x, VIEW.w), top: percent(y, VIEW.h) })

/** The bubble round its corner at the bottom left, where the tail hangs from: one outline, so the tail and the bubble are one shape. */
const { w, h, tail } = BUBBLE
const R = RADIUS
const BUBBLE_PATH = [
  `M${R} ${-h}H${w - R}A${R} ${R} 0 0 1 ${w} ${-h + R}V${-R}A${R} ${R} 0 0 1 ${w - R} 0`,
  `H${R + 20}C${R + 6} 0 ${R / 2} ${tail * 0.45} 1 ${tail}C0 ${tail * 0.5} 0 ${tail * 0.2} 0 ${-R / 2}V${-h + R}A${R} ${R} 0 0 1 ${R} ${-h}Z`,
].join('')

/** A field of the record, drawn round its own middle. */
const Field = () => <rect x={-SLOT.w / 2} y={-SLOT.h / 2} width={SLOT.w} height={SLOT.h} rx={RADIUS} />

function Drawing() {
  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
      {/* The patient's bubble, its tail at the corner it was sent from. */}
      <g {...drawn('bubble')} className="scene-house">
        <path d={BUBBLE_PATH} />
      </g>
      {TRACKS.map((curve, word) => (
        <path key={word} data-part={`trail-${word}`} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[`trail-${word}`].dash }} className="scene-trail" />
      ))}
      {ROWS.map((_, field) => (
        <g key={field} {...drawn(`slot-${field}`)}>
          <g className="scene-house">
            <Field />
          </g>
          <g className="scene-house-lit" {...drawn(`filled-${field}`)}>
            <Field />
          </g>
        </g>
      ))}
      <rect x={stageX(0)} y={STAGE_Y - 1.5} width={stageX(STAGES - 1) - stageX(0)} height={3} rx={1.5} className="scene-house" />
      {Array.from({ length: STAGES }, (_, stage) => (
        <g key={stage} {...drawn(`stage-${stage}`)}>
          <circle r={6} className="pustu-stage" />
          <circle r={7.5} className="scene-house-lit" {...drawn(`stage-lit-${stage}`)} />
        </g>
      ))}
      <circle {...drawn('pointer')} r={12} data-accent className="pustu-pointer" />
      <rect {...drawn('scan')} x={-72} y={-2} width={144} height={4} rx={2} className="scene-scan" />
      {TRACKS.map((_, word) => (
        <g key={word} {...drawn(`ball-${word}`)}>
          <g {...drawn(`ball-body-${word}`)}>
            <circle r={9} data-accent className="scene-ball" />
            <rect x={-4.5} y={-3} width={2.6} height={6} rx={1.3} className="scene-eye" />
            <rect x={1.9} y={-3} width={2.6} height={6} rx={1.3} className="scene-eye" />
          </g>
        </g>
      ))}
    </svg>
  )
}

/**
 * Chatbot PUSTU as a short story that plays over and over: the interview waits
 * on the patient's symptoms; the patient answers in one message, the very one
 * the study quotes; each of its four facts is recognised and goes into its own
 * field of the record, out of the order it was said in; the four stages light
 * at once and the interview moves on past them. story.ts is the story,
 * lib/scene/engine.ts runs it. As rendered here, and without JavaScript, the
 * record is full and the interview has moved on.
 */
export function Scene({ name }: { name: string }) {
  const copy = COPY[useLocale() as Locale]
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
    <div ref={root} role="img" aria-label={copy.label} data-scene="chatbot-pustu" data-name={name} className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <Drawing />
        {WORDS.map((word, index) => (
          <span key={word} className="pustu-word" {...set(`word-${index}`, place(WORD_X, ROWS[index]))}>
            {word}
          </span>
        ))}
        {WORDS.map((word, index) => (
          <span key={word} className="pustu-word pustu-tag" {...set(`tag-${index}`, place(WORD_X, ROWS[index]))}>
            {word}
          </span>
        ))}
        <span className="pustu-record" {...set('record', place(RECORD.x, RECORD.y))}>
          {copy.record}
        </span>
        {copy.fields.map((field, index) => (
          <span key={field} className="pustu-field" {...set(`name-${index}`, place(SLOT.x, ROWS[index]))}>
            {field}
          </span>
        ))}
        {copy.fields.map((field, index) => (
          <span key={field} className="pustu-field pustu-field-lit" {...set(`filled-name-${index}`, place(SLOT.x, ROWS[index]))}>
            {field}
          </span>
        ))}
      </div>
    </div>
  )
}
