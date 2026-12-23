'use client'

import Image from 'next/image'
import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import type { SceneLoading } from '@/components/scene/featured'
import { Agent, Bubble, Buildings, Form, Neighbour, Officer, Status } from '@/components/scene/tabe-art'
import { CODE, COPY, SHOTS } from '@/components/scene/tabe-copy'
import { partsAt, SHOT_PLACES, STILL } from '@/components/scene/tabe-story'
import { FIRST, FRAME, GROUND, HOME, LONTARA, RAIL, SPAN, STOPS } from '@/components/scene/tabe-street'
import type { Locale } from '@/i18n/routing'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const VIEW_BOX = `0 0 ${FRAME.w} ${FRAME.h}`

/** How far each layer goes with the pointer, in the drawing's units: what is far follows it, what is near goes against it. */
const DEPTH = { sky: 6, houses: 3, front: -3 } as const

/** The street itself: buildings far behind, the ground with its stops, the agent on its rail, the officer's screen and the form. */
function Street() {
  return (
    <svg viewBox={VIEW_BOX} className="scene-world">
      <g {...drawn('sky')} data-depth={DEPTH.sky} className="tabe-sky">
        <Buildings layer="sky" />
      </g>
      <g {...drawn('houses')} data-depth={DEPTH.houses} className="tabe-houses">
        <Buildings layer="houses" />
      </g>
      <g {...drawn('world')}>
        <path d={`M${FIRST.x - FRAME.w} ${GROUND}H${SPAN + FRAME.w * 1.5}`} className="scene-track" />
        <path data-part="trail" d={`M${HOME} ${GROUND}H${LONTARA}`} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still.trail.dash }} className="scene-trail" />
        {STOPS.map(({ name, x }) => (
          <g key={name} transform={`translate(${x} ${GROUND})`}>
            <circle r={7} className="tabe-pip" />
            <circle {...drawn(`lit-${name}`)} r={7} data-accent className="scene-ball" />
          </g>
        ))}
        <path d={`M${RAIL.from} ${RAIL.y}H${RAIL.to}`} className="tabe-rail" />
        {/* As tall as one unit: the story draws it out to the agent's head. */}
        <rect {...drawn('arm')} x={-4} width={8} height={1} className="scene-house" />
        <g {...drawn('agent')} className="scene-house-lit">
          <Agent />
        </g>
        <Officer drawn={drawn} />
        <Form drawn={drawn} />
      </g>
    </svg>
  )
}

/** The names on the street. They are set in type, so they go along in a layer of their own. */
function Names({ agent, words }: { agent: string; words: Record<string, string> }) {
  return (
    <div className="tabe-names" {...set('names')}>
      <span className="scene-name tabe-name" {...set('name-agent', { left: 0, bottom: percent(FRAME.h - RAIL.y + 11, FRAME.h) })}>
        {agent}
      </span>
      {STOPS.map(({ name, x }) => (
        <span key={name} className="scene-name tabe-name tabe-name-stop" {...set(`name-${name}`, { left: percent(x, FRAME.w), top: percent(GROUND + 15, FRAME.h) })}>
          {words[name]}
        </span>
      ))}
    </div>
  )
}

/**
 * Tabe Lontara as a short story that plays over and over: one complaint that
 * is spoken into a phone and followed down a street, past the agent and its
 * four steps, the officer and the form of Lontara+, until word of it reaches
 * a phone again. tabe-story.ts is the story, tabe-street.ts the street and
 * lib/scene/engine.ts what runs it. As rendered here, and without JavaScript,
 * it is two real screens of the app alone, which are the one part of this a
 * screen reader is told about.
 */
export function TabeScene({ name, loading }: { name: string; loading?: SceneLoading }) {
  const copy = COPY[useLocale() as Locale]
  const root = useRef<HTMLDivElement>(null)
  const words: Record<string, string> = {
    home: copy.citizen,
    ...Object.fromEntries(copy.steps.map((step, index) => [`step-${index}`, step])),
    officer: copy.officer,
    draft: copy.draft,
  }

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
      <div className="scene-stage tabe-stage" {...set('stage')}>
        <div aria-hidden="true" className="scene-diagram" {...set('diagram')}>
          <Street />
          <Names agent={name} words={words} />
        </div>

        <div className="tabe-phones" {...set('phones')}>
          {SHOTS.map((shot, index) => (
            <div key={shot.src} className="tabe-shot" {...set(`shot-${index}`, { left: percent(SHOT_PLACES[index].x, 1), top: percent(SHOT_PLACES[index].y, 1) })}>
              <Image {...shot} loading={loading} alt={copy.shots[index]} sizes="(min-width: 64rem) 14rem, 45vw" className="h-full w-full" />
            </div>
          ))}
        </div>

        {/* The complaint goes in front of the phones it comes out of. */}
        <div aria-hidden="true" className="tabe-front">
          <svg viewBox={VIEW_BOX} className="scene-world">
            <g {...drawn('front')} data-depth={DEPTH.front}>
              <Neighbour drawn={drawn} />
              <g {...drawn('bubble')}>
                <Bubble drawn={drawn} />
              </g>
              <Status drawn={drawn} />
            </g>
          </svg>
          <span className="tabe-code" {...set('code', { left: '50%', bottom: '2%' })}>
            {CODE}
          </span>
        </div>
      </div>
    </div>
  )
}
