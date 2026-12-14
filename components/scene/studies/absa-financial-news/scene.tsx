'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { ABSA_COPY, ENTITIES, HEADLINE, MODEL_NAME, TOKENS } from '@/components/scene/studies/absa-financial-news/copy'
import { BINS, CUP, FEED, HEADLINE_TOP, HEADS, INPUT_Y, LABEL, LAYER, LAYERS, MODEL, MODEL_CENTER, NAME_END, OUT, partsAt, PASSES, STILL, VIEW } from '@/components/scene/studies/absa-financial-news/story'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const left = (x: number) => percent(x, VIEW.w)
const top = (y: number) => percent(y, VIEW.h)
/** Placeholder bars for the words of the sentence in the input, never the words themselves. */
const WORDS = [1.3, 2, 1, 1.6] as const

/** A line that is drawn as the ball goes down it. */
function Trail({ curve, name }: { curve: Readonly<Parameters<typeof pathOf>[0]>; name: string }) {
  return <path data-part={name} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[name].dash }} className="scene-trail" />
}

/** A bin of the head, open at the top, once unlit and once lit over it. */
function Bin({ index }: { index: number }) {
  const cup = `M${-CUP.half} ${CUP.mouth}V0a${CUP.half} ${CUP.half} 0 0 0 ${CUP.half * 2} 0V${CUP.mouth}`
  return (
    <g {...drawn(`bin-${index}`)}>
      <path d={cup} className="scene-cup" />
      <g className="scene-house-lit" {...drawn(`bin-lit-${index}`)}>
        <path d={cup} className="scene-cup" />
      </g>
    </g>
  )
}

function Drawing() {
  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true" className="scene-world">
      <g {...drawn('map')}>
        <path d={pathOf(FEED)} className="scene-track" />
        {OUT.map((curve, index) => (
          <path key={index} d={pathOf(curve)} className="scene-track" />
        ))}
      </g>
      {PASSES.map(({ sentiment }, index) => (
        <g key={index}>
          <Trail curve={FEED} name={`trail-in-${index}`} />
          <Trail curve={OUT[sentiment]} name={`trail-out-${index}`} />
        </g>
      ))}
      {BINS.map((_, index) => (
        <Bin key={index} index={index} />
      ))}
      {PASSES.map((_, index) => (
        <g key={index} {...drawn(`ball-${index}`)}>
          <g {...drawn(`ball-body-${index}`)}>
            <circle r={10} data-accent className="scene-ball" />
            <rect x={-5} y={-3.2} width={2.8} height={6.4} rx={1.4} className="scene-eye" />
            <rect x={2.2} y={-3.2} width={2.8} height={6.4} rx={1.4} className="scene-eye" />
          </g>
        </g>
      ))}
      <g {...drawn('model')}>
        <g transform={`translate(${-MODEL_CENTER.x} ${-MODEL_CENTER.y})`}>
          <rect x={MODEL.x} y={MODEL.y} width={MODEL.w} height={MODEL.h} rx={MODEL.r} className="scene-house-lit" />
          {LAYERS.map(({ y }, index) => (
            <g key={index}>
              <rect x={LAYER.x} y={y} width={LAYER.w} height={LAYER.h} rx={LAYER.h / 2} className="scene-socket" />
              <rect {...drawn(`layer-${index}`)} x={LAYER.x} y={y} width={LAYER.w} height={LAYER.h} rx={LAYER.h / 2} data-accent className="scene-ball" />
            </g>
          ))}
          {HEADS.map(({ x, y }, index) => (
            <g key={index}>
              <circle cx={x} cy={y} r={6} className="scene-socket" />
              <circle {...drawn(`head-${index}`)} cx={x} cy={y} r={6} data-accent className="scene-ball" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}

/** The headline, one line to an entity, each entity once plain and once marked over it. */
function Headline() {
  return (
    <p className="absa-headline" {...set('headline', { left: '50%', top: top(HEADLINE_TOP) })}>
      {HEADLINE.lines.map((line, index) => {
        const rest = line.slice(ENTITIES[index].length).trimStart()
        return (
          <span key={line} className="absa-line">
            <span className="absa-entity">
              {ENTITIES[index]}
              <span aria-hidden="true" className="absa-mark" {...set(`mark-${index}`)}>
                {ENTITIES[index]}
              </span>
            </span>
            {rest}
          </span>
        )
      })}
    </p>
  )
}

/** The model's input: the entity in its slot, then the sentence, as the study writes it. */
function Input() {
  return (
    <p className="absa-input" {...set('input', { left: '50%', top: top(INPUT_Y) })}>
      <span className="absa-token">{TOKENS.cls}</span>
      <span className="absa-slot">
        {ENTITIES.map((entity, index) => (
          <span key={entity} {...set(`slot-${index}`)}>
            {entity}
          </span>
        ))}
      </span>
      <span className="absa-token">{TOKENS.sep}</span>
      {WORDS.map((width, index) => (
        <span key={index} className="absa-word" style={{ width: `${width}em` }} />
      ))}
      <span className="absa-token">{TOKENS.sep}</span>
    </p>
  )
}

/**
 * Aspect-based sentiment on financial news as a short story that plays over
 * and over: one headline is read once for each entity it names, the entity
 * and the sentence go through RoBERTa-base together, and its three-class head
 * drops Gold in positive and Silver in negative. story.ts is the story,
 * lib/scene/engine.ts runs it. As rendered here, and without JavaScript, both
 * have landed. Every word in it is the study's own.
 */
export function Scene({ name }: { name: string }) {
  const copy = ABSA_COPY[useLocale() as Locale]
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
    <div ref={root} role="img" aria-label={copy.alt} data-name={name} data-scene="absa-financial-news" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <Drawing />
        <Headline />
        <Input />
        <span className="absa-model-name" {...set('name-model', { right: left(VIEW.w - NAME_END), top: top(MODEL_CENTER.y) })}>
          {MODEL_NAME}
        </span>
        {BINS.map(({ x, y }, index) => (
          <span key={index} className="scene-name" {...set(`class-${index}`, { left: left(x), top: top(y + LABEL.name) })}>
            {copy.classes[index]}
          </span>
        ))}
        {PASSES.map(({ entity, sentiment }, index) => (
          <span key={index} className="absa-chip" {...set(`entity-${index}`, { left: left(BINS[sentiment].x), top: top(BINS[sentiment].y + LABEL.entity) })}>
            {ENTITIES[entity]}
          </span>
        ))}
      </div>
    </div>
  )
}
