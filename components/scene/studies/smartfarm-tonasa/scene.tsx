'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { COPY, NAMES } from '@/components/scene/studies/smartfarm-tonasa/copy'
import { BAND, BUTTON, CHIP, CROSSING, FORECAST, HOP, LABEL, MELON, NODE, NOTE, PANEL, PHONE, PROBE, PUSH_AT, READINGS, SCREEN, SOLUTION, SPUR, TANK, TDS_AT, VIEW, WINDOW, WIRE } from '@/components/scene/studies/smartfarm-tonasa/layout'
import { partsAt, STILL } from '@/components/scene/studies/smartfarm-tonasa/story'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const here = (x: number, y: number) => `translate(${x} ${y})`
const n2 = (value: number) => Math.round(value * 10) / 10

/** A part that grows and shrinks round `x, y` while what is in it is drawn in the scene's own units. */
function Around({ name, x, y, className, children }: { name: string; x: number; y: number; className?: string; children: React.ReactNode }) {
  return (
    <g transform={here(x, y)}>
      <g {...drawn(name)} className={className}>
        <g transform={here(-x, -y)}>{children}</g>
      </g>
    </g>
  )
}

function Tank() {
  const bottom = WINDOW.y + WINDOW.h
  return (
    <Around name="tank" x={TANK.x + TANK.w / 2} y={TANK.y + TANK.h}>
      <rect x={TANK.x} y={TANK.y} width={TANK.w} height={TANK.h} rx={TANK.r} className="scene-house-lit" />
      <rect x={WINDOW.x} y={WINDOW.y} width={WINDOW.w} height={WINDOW.h} rx={WINDOW.r} className="scene-socket" />
      <g transform={here(WINDOW.x, bottom)}>
        <g {...drawn('level')}>
          <rect y={-SOLUTION} width={WINDOW.w} height={SOLUTION} rx={WINDOW.r} className="scene-house" />
          <rect {...drawn('nutrient')} y={-SOLUTION} width={WINDOW.w} height={SOLUTION} rx={WINDOW.r} className="sf-nutrient" />
        </g>
      </g>
      {/* The melon's roots hang in the solution: there is no soil. */}
      <path d={`M${MELON.x - 8} ${TANK.y}v40M${MELON.x} ${TANK.y}v52M${MELON.x + 8} ${TANK.y}v34`} className="sf-root" />
      <path d={`M${NODE.x} ${PROBE.top}V${PROBE.tip}`} className="sf-probe" />
      <circle cx={NODE.x} cy={PROBE.tip} r={5} className="scene-house-lit" />
      <rect x={NODE.x - 18} y={NODE.y - 9} width={36} height={18} rx={5} className="scene-house-lit" />
      <circle cx={NODE.x + 9} cy={NODE.y} r={3} className="scene-socket" />
    </Around>
  )
}

/** The net of a netted melon: short strokes each way across it, kept inside its round. */
const NET = [-11, 0, 11].flatMap((offset) => {
  const half = Math.sqrt(MELON.r ** 2 - offset ** 2) - 8
  const [c, s] = [Math.SQRT1_2, Math.SQRT1_2]
  return [1, -1].map((way) => `M${n2(offset * c - half * s * way)} ${n2(offset * s * way + half * c)}L${n2(offset * c + half * s * way)} ${n2(offset * s * way - half * c)}`)
}).join('')

function Melon() {
  const leaf = (way: 1 | -1) => `M${MELON.x + way * 4} ${TANK.y - 14}q${way * 12} -16 ${way * 34} -10q${way * -12} 16 ${way * -34} 10z`
  return (
    <Around name="melon" x={MELON.x} y={TANK.y}>
      <path d={`M${MELON.x - 14} ${TANK.y - 12}h28l-4 12h-20z`} className="scene-house-lit" />
      <path d={`${leaf(-1)}${leaf(1)}`} className="scene-house-lit" />
      <rect x={MELON.x - 2.5} y={MELON.y - MELON.r - 7} width={5} height={10} rx={2.5} className="scene-house-lit" />
      <circle cx={MELON.x} cy={MELON.y} r={MELON.r} className="scene-house-lit" />
      <path d={NET} transform={here(MELON.x, MELON.y)} className="sf-net" />
    </Around>
  )
}

function Chart() {
  const { from, to, spread } = FORECAST
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  return (
    <>
      <Around name="panel" x={PANEL.x + PANEL.w / 2} y={PANEL.y + PANEL.h / 2}>
        <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={PANEL.r} className="scene-house-lit" />
      </Around>
      <g transform={here(BAND.x, BAND.mid)}>
        <rect {...drawn('band')} y={-BAND.half} width={BAND.w} height={BAND.half * 2} rx={BAND.r} className="sf-band" />
      </g>
      <g transform={here(from.x, from.y)}>
        <path {...drawn('fan')} d={`M${dx} ${dy - spread}L0 0L${dx} ${dy + spread}`} className="sf-fan" />
      </g>
      <path data-part="forecast" d={`M${from.x} ${from.y}L${to.x} ${to.y}`} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still.forecast.dash }} className="sf-forecast" />
      {READINGS.map((_, index) => (
        <circle key={index} {...drawn(`reading-${index}`)} r={5.5} className="scene-ball" />
      ))}
      <g transform={here(CROSSING.x, CROSSING.y)}>
        <circle {...drawn('crossing')} r={7} className="sf-crossing" />
      </g>
    </>
  )
}

function Phone() {
  const middle = { x: PHONE.x + PHONE.w / 2, y: PHONE.y + PHONE.h / 2 }
  const body = <rect x={PHONE.x} y={PHONE.y} width={PHONE.w} height={PHONE.h} rx={PHONE.r} />
  return (
    <Around name="phone" x={middle.x} y={middle.y}>
      <g className="scene-house">{body}</g>
      <Around name="phone-lit" x={middle.x} y={middle.y} className="scene-house-lit">
        {body}
      </Around>
      <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={SCREEN.r} className="scene-socket" />
      <rect x={NOTE.x} y={NOTE.y + NOTE.h + 18} width={56} height={5} rx={2.5} className="scene-house" />
      <rect x={NOTE.x} y={NOTE.y + NOTE.h + 30} width={38} height={5} rx={2.5} className="scene-house" />
      <g {...drawn('note')}>
        <rect x={NOTE.x} y={NOTE.y} width={NOTE.w} height={NOTE.h} rx={NOTE.r} data-accent className="scene-ball" />
        {/* A drop of the solution, and two lines of the reason that comes with the advice. */}
        <path d={`M${NOTE.x + 14} ${NOTE.y + 14}c5 7 8 10 8 14a8 8 0 0 1 -16 0c0 -4 3 -7 8 -14z`} className="scene-eye" />
        {[0, 1].map((line) => (
          <g key={line} transform={here(NOTE.x + 30, NOTE.y + 17 + line * 10)}>
            <rect {...drawn(`bar-${line}`)} width={line ? 22 : 34} height={5} rx={2.5} className="scene-eye" />
          </g>
        ))}
      </g>
      <g transform={here(BUTTON.x, BUTTON.y)}>
        <g {...drawn('button')}>
          <circle r={BUTTON.r} className="scene-house" />
          <circle {...drawn('press')} r={BUTTON.r} data-accent className="scene-ball" />
          <path data-part="tick" d="M-7 0.5l4.5 5 9.5 -10.5" pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still.tick.dash }} className="sf-tick" />
        </g>
      </g>
    </Around>
  )
}

/**
 * Smartfarm Tonasa as a short story that plays over and over: the TDS probe
 * in the melon's tank sends readings to the worker's chart, the worker learns
 * the healthy range from them and forecasts when the solution will need
 * refilling, and that recommendation goes to the manager's phone, who agrees;
 * the tank is full again. The dotted way from the chart down to the tank's tap
 * is automatic action, which the study left out on purpose, so it never
 * lights. story.ts is the story, lib/scene/engine.ts runs it.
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
    <div ref={root} role="img" aria-label={copy.alt} data-name={name} data-scene="smartfarm-tonasa" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <g {...drawn('map')}>
            <path d={pathOf(WIRE)} className="sf-wire" />
            <path d={pathOf(HOP)} className="sf-wire" />
            <path d={`M${SPUR.x} ${SPUR.from}V${SPUR.to}`} className="scene-spur" />
            <rect x={SPUR.x - 11} y={SPUR.to} width={22} height={14} rx={4} className="scene-house" />
          </g>
          <Tank />
          <Melon />
          <Chart />
          <Phone />
          <g {...drawn('ball')}>
            <g {...drawn('ball-body')}>
              <circle r={9} data-accent className="scene-ball" />
              <rect x={-4.5} y={-3} width={2.6} height={6} rx={1.3} className="scene-eye" />
              <rect x={1.9} y={-3} width={2.6} height={6} rx={1.3} className="scene-eye" />
            </g>
          </g>
        </svg>
        <span className="sf-label" {...set('name-band', { left: percent(LABEL.x, VIEW.w), top: percent(LABEL.y, VIEW.h) })}>
          {copy.band}
        </span>
        <span className="sf-chip" {...set('refill', { right: percent(VIEW.w - CHIP.x, VIEW.w), top: percent(CHIP.y, VIEW.h) })}>
          {copy.refill}
        </span>
        <span className="scene-name sf-name" {...set('name-tds', { left: percent(TDS_AT.x, VIEW.w), top: percent(TDS_AT.y, VIEW.h) })}>
          {NAMES.probe}
        </span>
        <span className="scene-name sf-name" {...set('name-push', { right: percent(VIEW.w - PUSH_AT.x, VIEW.w), top: percent(PUSH_AT.y, VIEW.h) })}>
          {NAMES.push}
        </span>
      </div>
    </div>
  )
}
