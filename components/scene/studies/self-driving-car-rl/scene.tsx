'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { COPY } from '@/components/scene/studies/self-driving-car-rl/copy'
import { AGENTS, BAR_X, CAPTION_Y, CAR, CELLS, CORNERS, CORNERS_D, GRID, HALF, LABEL, ORIGIN, PANELS, RANGE, RAYS, READOUT, ROAD_D, SPLIT, START, VIEW } from '@/components/scene/studies/self-driving-car-rl/layout'
import { partsAt, STILL } from '@/components/scene/studies/self-driving-car-rl/story'
import type { Locale } from '@/i18n/routing'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
/** A line that is drawn from its start by as much as its part says. */
const dashed = (name: string) => ({ 'data-part': name, pathLength: 1, strokeDasharray: '1 2', style: { strokeDashoffset: still[name].dash, opacity: still[name].opacity } })
const START_TURN = (START.heading * 180) / Math.PI
/** The two columns under the track: the gauges and the actions, by their middles. */
const CAPTION_X = [BAR_X[3], CELLS[4].x + READOUT.cell / 2] as const

/** The track as the builder leaves it: the grid, the corners and the lines placed on it, and the road rounded from them. */
function Track({ agent }: { agent: number }) {
  return (
    <>
      <rect {...drawn(`grid-${agent}`)} x={ORIGIN.x - GRID / 2} y={ORIGIN.y - GRID / 2} width={GRID * 10} height={GRID * 10} fill="url(#sdc-grid)" />
      <g {...drawn(`road-${agent}`)}>
        <path d={ROAD_D} className="sdc-wall" />
        <path d={ROAD_D} className="sdc-road" />
        <g transform={`translate(${START.x} ${START.y}) rotate(${START_TURN})`}>
          <rect x={-2} y={-HALF} width={4} height={HALF * 2} rx={2} className="scene-socket" />
          <rect {...drawn(`finish-lit-${agent}`)} x={-2} y={-HALF} width={4} height={HALF * 2} rx={2} className="scene-ball" />
        </g>
      </g>
      <path {...dashed(`polygon-${agent}`)} d={CORNERS_D} className="sdc-polygon" />
      {CORNERS.map((_, corner) => (
        <circle key={corner} {...drawn(`dot-${agent}-${corner}`)} r={4.5} className="scene-house-lit" />
      ))}
    </>
  )
}

/** A car seen from above, its headlights to the front, and the seven rays it casts. */
function Car({ agent }: { agent: number }) {
  return (
    <>
      <g {...drawn(`rays-${agent}`)}>
        {RAYS.map((angle, ray) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <line {...dashed(`ray-${agent}-${ray}`)} x2={RANGE} className="sdc-ray" />
            <circle {...drawn(`hit-${agent}-${ray}`)} r={2.5} className="scene-ball" />
          </g>
        ))}
      </g>
      <g {...drawn(`car-${agent}`)}>
        <g {...drawn(`car-body-${agent}`)}>
          <rect x={-CAR.w / 2} y={-CAR.h / 2} width={CAR.w} height={CAR.h} rx={5} data-accent className="scene-ball" />
          <rect x={4} y={-5.2} width={5} height={3.2} rx={1.6} className="scene-eye" />
          <rect x={4} y={2} width={5} height={3.2} rx={1.6} className="scene-eye" />
        </g>
      </g>
    </>
  )
}

/** Under the track: the seven sensors as gauges, and the nine actions with the one taken lit. */
function Readout({ agent }: { agent: number }) {
  const { base, tall, cell } = READOUT
  return (
    <g {...drawn(`readout-${agent}`)}>
      {BAR_X.map((x, ray) => (
        <g key={x}>
          <line x1={x} y1={base} x2={x} y2={base - tall} className="sdc-gauge" />
          <line {...dashed(`bar-${agent}-${ray}`)} x1={x} y1={base} x2={x} y2={base - tall} className="sdc-gauge-read" />
        </g>
      ))}
      <path d={`M${BAR_X[6] + 12} ${base - tall / 2 - 6}l6 6-6 6`} className="sdc-chevron" />
      {CELLS.map(({ x, y }, index) => (
        <g key={index}>
          <rect x={x} y={y} width={cell} height={cell} rx={3} className="scene-house" />
          <rect {...drawn(`act-${agent}-${index}`)} x={x} y={y} width={cell} height={cell} rx={3} className="scene-ball sdc-lit-cell" />
        </g>
      ))}
    </g>
  )
}

/**
 * The self-driving study as a short story that plays over and over: on a
 * split screen the same track is drawn for DQN and for PPO, each car casts its
 * seven sensors, drives into the wall on its first try and makes the lap on
 * the next, with the gauges and the nine actions below showing what it reads
 * and does. story.ts is the story, lib/scene/engine.ts runs it. As rendered
 * here, and without JavaScript, both laps are done.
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
    <div ref={root} role="img" aria-label={copy.alt} data-name={name} data-scene="self-driving-car-rl" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <defs>
            <pattern id="sdc-grid" patternUnits="userSpaceOnUse" x={ORIGIN.x - GRID / 2} y={ORIGIN.y - GRID / 2} width={GRID} height={GRID}>
              <circle cx={GRID / 2} cy={GRID / 2} r={1.5} className="scene-house" />
            </pattern>
          </defs>
          <path d={`M${SPLIT.x} ${SPLIT.top}V${SPLIT.bottom}`} className="sdc-split" />
          {AGENTS.map((agent, index) => (
            <g key={agent} transform={`translate(${PANELS[index]} 0)`}>
              <Track agent={index} />
              <Car agent={index} />
              <Readout agent={index} />
            </g>
          ))}
        </svg>
        {AGENTS.map((agent, index) => (
          <span key={agent} className="sdc-label" {...set(`label-${index}`, { left: percent(PANELS[index] + LABEL.x, VIEW.w), top: percent(LABEL.top, VIEW.h) })}>
            {agent}
            <span className="sdc-label-lit" {...set(`label-lit-${index}`)}>
              {agent}
            </span>
          </span>
        ))}
        {AGENTS.map((agent, index) =>
          [copy.sensors, copy.actions].map((word, caption) => (
            <span key={`${agent}-${caption}`} className="scene-name sdc-caption" {...set(`caption-${index}-${caption}`, { left: percent(PANELS[index] + CAPTION_X[caption], VIEW.w), top: percent(CAPTION_Y, VIEW.h) })}>
              {word}
            </span>
          )),
        )}
      </div>
    </div>
  )
}
