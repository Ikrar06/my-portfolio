'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import type { Locale } from '@/i18n/routing'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'
import { COPY, PRODUCT_NAME } from './copy'
import { BRACKET, CART, COUNT_Y, FAKES, GENUINE, HONEST_STARS, ITERATIONS, PHASES, PRODUCT, PRODUCT_STARS, PRODUCT_STARS_Y, REVIEW_STARS, RUN, SHOPPER, STACK, starPath, tickX, VIEW } from './layout'
import { partsAt, STILL } from './story'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const BIG_STAR = starPath(8.5)
const SMALL_STAR = starPath(5.5)
/** Where the name of each phase starts: under the first iteration of it. */
const PHASE_AT = { baseline: tickX(PHASES.baseline[0]) - 9, burst: tickX(PHASES.burst[0]) - 9, maintenance: tickX(PHASES.maintenance[0]) - 9 } as const

/** A review: its stars, and two lines of text drawn as bars. Fake ones are all five stars, in the accent. */
function Review({ name, stars, fake }: { name: string; stars: number; fake?: boolean }) {
  const { w, h, r } = STACK
  return (
    <g {...drawn(name)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} data-accent={fake || undefined} className={fake ? 'scene-ball' : 'scene-house'} />
      {REVIEW_STARS.map((x, star) => (
        <path key={x} d={SMALL_STAR} transform={`translate(${x - w / 2} ${-h / 2 + 12})`} className={fake ? 'scene-eye' : star < stars ? 'scene-house-lit' : 'scene-socket'} />
      ))}
      <rect x={-w / 2 + 88} y={-h / 2 + 9.5} width={40} height={5} rx={2.5} className={fake ? 'scene-eye' : 'scene-socket'} />
      <rect x={-w / 2 + 9} y={h / 2 - 12} width={fake ? 110 : 86} height={5} rx={2.5} className={fake ? 'scene-eye' : 'scene-socket'} />
    </g>
  )
}

/** The run of twenty iterations, with the two of the burst marked. */
function Run() {
  const band = { from: tickX(PHASES.burst[0]) - 9, to: tickX(PHASES.burst[1]) + 9 }
  const line = `M${RUN.from} ${RUN.y}H${RUN.to}`
  return (
    <g {...drawn('map')}>
      <rect x={band.from} y={RUN.y - 9} width={band.to - band.from} height={18} rx={9} className="scene-house" />
      <rect {...drawn('burst-lit')} x={band.from} y={RUN.y - 9} width={band.to - band.from} height={18} rx={9} data-accent className="scene-ball" />
      <path d={line} className="ets-run" />
      <path data-part="progress" d={line} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still.progress.dash }} className="ets-progress" />
      {Array.from({ length: ITERATIONS }, (_, index) => (
        <circle key={index} cx={tickX(index)} cy={RUN.y} r={2} className="scene-socket" />
      ))}
    </g>
  )
}

/** The product: a card with headphones on it and the five stars of its rating. */
function Product() {
  const { w, h, r } = PRODUCT
  return (
    <g {...drawn('product')}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} className="scene-house-lit" />
      <g transform="translate(0 -24)">
        <path d="M-30 14V2a30 30 0 0 1 60 0V14" className="ets-band" />
        <rect x={-40} y={2} width={18} height={32} rx={7} className="scene-socket" />
        <rect x={22} y={2} width={18} height={32} rx={7} className="scene-socket" />
      </g>
      {PRODUCT_STARS.map((x, star) => (
        <g key={x} transform={`translate(${x} ${PRODUCT_STARS_Y})`}>
          <path d={BIG_STAR} className="ets-star-off" />
          <path {...drawn(`star-${star}`)} d={BIG_STAR} data-accent={star >= HONEST_STARS || undefined} className={star < HONEST_STARS ? 'scene-socket' : 'scene-ball'} />
        </g>
      ))}
    </g>
  )
}

function Shopper({ name }: { name: 'a' | 'b' }) {
  return (
    <g {...drawn(`shopper-${name}`)}>
      <circle r={SHOPPER.r} className="scene-house-lit" />
      <g {...drawn(`eyes-${name}`)}>
        <rect x={-5} y={-3.5} width={3} height={7} rx={1.5} className="scene-socket" />
        <rect x={2} y={-3.5} width={3} height={7} rx={1.5} className="scene-socket" />
      </g>
    </g>
  )
}

function Cart() {
  const basket = 'M-32 -18H32L25 10Q24 15 19 15H-19Q-24 15 -25 10Z'
  return (
    <g {...drawn('cart')}>
      <g className="scene-house">
        <path d={basket} />
        <circle cx={-14} cy={23} r={4.5} />
        <circle cx={14} cy={23} r={4.5} />
      </g>
      <g {...drawn('cart-lit')} className="scene-house-lit">
        <path d={basket} />
        <circle cx={-14} cy={23} r={4.5} />
        <circle cx={14} cy={23} r={4.5} />
      </g>
      <path d="M-20 -6H20M-18 4H18" className="ets-cart-lines" />
    </g>
  )
}

/**
 * The e-commerce trust simulation as a short story that plays over and over:
 * a shopper reads the honest reviews of a low-quality product and leaves; a
 * burst of fake five-star reviews buries them; the next shopper reads the same
 * top three, buys, and the conversion counts up to the study's 54%. story.ts
 * is the story, lib/scene/engine.ts runs it. As rendered here, and without
 * JavaScript, the shopper is in the cart and the number is counted.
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
    <div ref={root} role="img" aria-label={copy.alt} data-name={name} data-scene="ecommerce-trust-simulation" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <Run />
          <Product />
          {GENUINE.map((stars, index) => (
            <Review key={index} name={`genuine-${index}`} stars={stars} />
          ))}
          {Array.from({ length: FAKES }, (_, index) => (
            <Review key={index} name={`fake-${index}`} stars={5} fake />
          ))}
          <path data-part="bracket" d={`M${BRACKET.x - 8} ${BRACKET.top}H${BRACKET.x}V${BRACKET.bottom}H${BRACKET.x - 8}`} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still.bracket.dash, opacity: still.bracket.opacity }} className="ets-bracket" />
          <Shopper name="a" />
          <Shopper name="b" />
          <Cart />
          <g {...drawn('playhead')}>
            <circle r={8} className="scene-house-lit" />
            <circle r={3} className="scene-socket" />
          </g>
        </svg>
        {(['baseline', 'burst', 'maintenance'] as const).map((phase) => (
          <span key={phase} className="scene-name ets-phase" {...set(`phase-${phase}`, { left: percent(PHASE_AT[phase], VIEW.w), top: percent(RUN.y + 14, VIEW.h) })}>
            {copy.phases[phase]}
          </span>
        ))}
        <span className="scene-name" {...set('name', { left: percent(PRODUCT.x, VIEW.w), top: percent(PRODUCT.y + PRODUCT.h / 2 + 10, VIEW.h) })}>
          {PRODUCT_NAME}
        </span>
        <span className="scene-name ets-quality" {...set('quality', { left: percent(PRODUCT.x, VIEW.w), top: percent(PRODUCT.y + PRODUCT.h / 2 + 38, VIEW.h) })}>
          {copy.quality}
        </span>
        <span className="scene-name scene-name-side" {...set('count-label', { right: percent(VIEW.w - CART.x + 40, VIEW.w), top: percent(COUNT_Y, VIEW.h) })}>
          {copy.conversion}
        </span>
        <span className="scene-count-chip" {...set('count', { left: percent(CART.x, VIEW.w), top: percent(COUNT_Y, VIEW.h) })}>
          <span data-part="count-text">{still['count-text'].text}</span>
        </span>
      </div>
    </div>
  )
}
