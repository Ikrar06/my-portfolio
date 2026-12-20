'use client'

import Image from 'next/image'
import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { CODE, COPY, SHOTS } from '@/components/scene/tabe-copy'
import { CORE, DRAFT_LINES, INPUTS, LONTARA, OFFICER, PHONE, partsAt, SHOT_PLACES, STEP_AT, STEPS, STILL, TRACK_OUT, TRACK_SEND, TRACKS_IN, VIEW } from '@/components/scene/tabe-story'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`

/** Every track with the name its trail and its ball go by. */
const TRACKS = [...TRACKS_IN.map((curve, index) => ({ curve, name: `in-${index}` })), { curve: TRACK_OUT, name: 'out' }, { curve: TRACK_SEND, name: 'send' }]

/** What came out of the phone, each drawn round its own middle in the card's colour: the voice, a pin for the place, a camera for the photo. */
const INPUT_MARKS = [
  <g key="voice">
    {[-6, 0, 6].map((x, bar) => (
      <rect key={x} x={x - 1.75} y={bar === 1 ? -8 : -5} width={3.5} height={bar === 1 ? 16 : 10} rx={1.75} />
    ))}
  </g>,
  <g key="place">
    <path d="M0 10c0 0-7-6.5-7-11.5a7 7 0 0 1 14 0C7 3.5 0 10 0 10Z" />
    <circle cy={-1.5} r={2.6} className="scene-house-lit" />
  </g>,
  <g key="photo">
    <rect x={-10} y={-6} width={20} height={14} rx={3.5} />
    <rect x={-4} y={-9.5} width={8} height={4.5} rx={1.5} />
    <circle cy={1} r={3.8} className="scene-house-lit" />
  </g>,
]

function Ball({ name }: { name: string }) {
  return (
    <g {...drawn(`ball-${name}`)}>
      <g {...drawn(`ball-body-${name}`)}>
        <circle r={9} data-accent className="scene-ball" />
        <rect x={-4.5} y={-3} width={2.6} height={6} rx={1.3} className="scene-eye" />
        <rect x={1.9} y={-3} width={2.6} height={6} rx={1.3} className="scene-eye" />
      </g>
    </g>
  )
}

/** The officer's screen: a window with its bar and a few lines, dim until the complaint reaches it. */
function Dashboard() {
  return (
    <>
      <rect x={-40} y={-23} width={80} height={46} rx={10} />
      <path d="M-30 -12h60" className="scene-shell-rule" />
      <rect x={-30} y={-3} width={34} height={4} rx={2} className="scene-socket" />
      <rect x={-30} y={6} width={48} height={4} rx={2} className="scene-socket" />
    </>
  )
}

/**
 * Tabe Lontara as a short story that plays over and over: a citizen talks to
 * a phone, their voice, place and photo roll into the agent, the complaint
 * gets its tracking number, the agent does its four steps, an officer checks
 * it and it lands as a draft on Lontara+, and then the real thing, two
 * screens of the app. tabe-story.ts is the story, lib/scene/engine.ts runs it.
 * As rendered here, and without JavaScript, it is the two screens alone,
 * which are the one part of this a screen reader is told about.
 */
export function TabeScene({ name }: { name: string }) {
  const copy = COPY[useLocale() as Locale]
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const { frame, lean, dispose } = drawParts(el, partsAt, STILL)
    const stop = playScene(el, { frame, lean, still: STILL }, el.closest<HTMLElement>('.work-card'))
    return () => {
      stop()
      dispose()
    }
  }, [])

  return (
    <div ref={root} data-scene="tabe-lontara" className="scene">
      <div className="scene-stage scene-stage-whole" {...set('stage')}>
        <div aria-hidden="true" className="scene-diagram" {...set('diagram')}>
          <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
            <g {...drawn('map')}>
              {TRACKS.map(({ curve, name: track }) => (
                <path key={track} d={pathOf(curve)} className="scene-track" />
              ))}
            </g>
            {TRACKS.map(({ curve, name: track }) => (
              <path key={track} data-part={`trail-${track}`} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[`trail-${track}`].dash }} className="scene-trail" />
            ))}

            <g {...drawn('phone')}>
              <rect x={-28} y={-50} width={56} height={100} rx={13} className="scene-house-lit" />
              <rect x={-8} y={-43} width={16} height={4} rx={2} className="scene-socket" />
              <g transform="translate(0 -12)">
                {Array.from({ length: 4 }, (_, bar) => (
                  <rect key={bar} {...drawn(`bar-${bar}`)} x={-2} y={-11} width={4} height={22} rx={2} className="scene-socket" />
                ))}
              </g>
              <g transform="translate(0 30)">
                <circle {...drawn('listening')} r={13} data-accent className="tabe-ring" />
                <circle r={9} data-accent className="scene-ball" />
                <rect x={-2} y={-5} width={4} height={7} rx={2} className="scene-eye" />
              </g>
            </g>

            {INPUTS.map((_, index) => (
              <g key={index} {...drawn(`input-${index}`)}>
                <rect x={-17} y={-17} width={34} height={34} rx={10} className="scene-house-lit" />
                <g className="scene-socket">{INPUT_MARKS[index]}</g>
              </g>
            ))}

            <g {...drawn('officer')}>
              <g className="scene-house">
                <Dashboard />
              </g>
              <g className="scene-house-lit" {...drawn('officer-lit')}>
                <Dashboard />
              </g>
            </g>
            <g {...drawn('check')}>
              <circle r={9} data-accent className="scene-ball" />
              <path d="M-4 0.5l2.6 2.6L4 -3" className="tabe-tick" />
            </g>

            <g {...drawn('draft')}>
              <rect x={-25} y={-23} width={50} height={46} rx={8} className="scene-house" />
              <g {...drawn('draft-lit')} className="scene-house-lit">
                <rect x={-25} y={-23} width={50} height={46} rx={8} />
                {Array.from({ length: DRAFT_LINES }, (_, line) => (
                  // Each line is written from its left end.
                  <g key={line} transform={`translate(-15 ${-11 + line * 10})`}>
                    <rect {...drawn(`draft-line-${line}`)} y={-2} width={line === DRAFT_LINES - 1 ? 18 : 30} height={4} rx={2} className="scene-socket" />
                  </g>
                ))}
              </g>
            </g>

            <g {...drawn('core')} className="scene-house-lit">
              <rect x={-34} y={-28} width={68} height={56} rx={18} />
              <rect x={-11} y={-9} width={6} height={13} rx={3} className="scene-socket" />
              <rect x={5} y={-9} width={6} height={13} rx={3} className="scene-socket" />
            </g>

            {Array.from({ length: STEPS }, (_, step) => {
              const { x, y } = STEP_AT(step)
              return (
                <g key={step} transform={`translate(${x} ${y})`}>
                  <circle {...drawn(`pip-${step}`)} r={5} className="tabe-pip" />
                  <circle {...drawn(`step-${step}`)} r={5} data-accent className="scene-ball" />
                </g>
              )
            })}

            {TRACKS.map(({ name: track }) => (
              <Ball key={track} name={track} />
            ))}
          </svg>

          <span className="scene-name scene-name-top" {...set('name-phone', { left: percent(PHONE.x, VIEW.w), bottom: percent(VIEW.h - PHONE.y + 58, VIEW.h) })}>
            {copy.citizen}
          </span>
          <span className="tabe-code" {...set('code', { left: percent(PHONE.x, VIEW.w), top: percent(PHONE.y + 60, VIEW.h) })}>
            {CODE}
          </span>
          <span className="scene-name scene-name-side tabe-name-before" {...set('name-core', { right: percent(VIEW.w - CORE.x + 42, VIEW.w), top: percent(CORE.y, VIEW.h) })}>
            {name}
          </span>
          {copy.steps.map((step, index) => {
            const { x, y } = STEP_AT(index)
            return (
              <span key={step} className="scene-name scene-name-side tabe-step" {...set(`name-step-${index}`, { left: percent(x + 9, VIEW.w), top: percent(y, VIEW.h) })}>
                {step}
              </span>
            )
          })}
          <span className="scene-name" {...set('name-officer', { left: percent(OFFICER.x, VIEW.w), top: percent(OFFICER.y + 30, VIEW.h) })}>
            {copy.officer}
          </span>
          <span className="scene-name tabe-name-whole" {...set('name-draft', { left: percent(LONTARA.x, VIEW.w), top: percent(LONTARA.y + 30, VIEW.h) })}>
            {copy.draft}
          </span>
        </div>

        {SHOTS.map((shot, index) => (
          <div key={shot.src} className="tabe-shot" {...set(`shot-${index}`, { left: percent(SHOT_PLACES[index].x, 1), top: percent(SHOT_PLACES[index].y, 1) })}>
            <Image {...shot} alt={copy.shots[index]} sizes="(min-width: 64rem) 14rem, 45vw" className="h-full w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
