'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { COMPLAINTS } from '@/components/figure/complaint-graph-figure'
import { RANGE } from '@/components/scene/complaints-copy'
import { BUILDINGS, DOTS, GROUND, LIFT_AT, LINKS, MARKED, NODE_R, NODES, partsAt, STILL, STRONGEST, VIEW } from '@/components/scene/complaints-story'
import type { Locale } from '@/i18n/routing'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const percent = (value: number, of: number) => `${(value / of) * 100}%`
/** A name stands above the top kind and below the others, clear of the node. */
const NAME_GAP = 22
/** Windows: two to a floor, a floor every 14 units. */
const windowsOf = (h: number) => Array.from({ length: Math.floor((h - 12) / 14) }, (_, floor) => -h + 9 + floor * 14)

function Building({ index, w, h, lit }: { index: number; w: number; h: number; lit?: boolean }) {
  return (
    <>
      <rect x={-w / 2} y={-h} width={w} height={h + 8} rx={7} className={lit ? 'scene-ball' : 'scene-house-lit'} data-accent={lit || undefined} />
      {windowsOf(h).map((y) => (
        <g key={`${index}-${y}`} className={lit ? 'scene-eye' : 'scene-socket'}>
          <rect x={-8} y={y} width={5} height={7} rx={1.5} />
          <rect x={3} y={y} width={5} height={7} rx={1.5} />
        </g>
      ))}
    </>
  )
}

/**
 * The NYC 311 study as a short story that plays over and over: a street stands
 * up, complaints leave its windows and gather in six kinds, the kinds are
 * joined and one pair marked, and the buildings with the whole pattern light
 * up as their number is counted. complaints-story.ts is the story,
 * lib/scene/engine.ts runs it. As rendered here, and without JavaScript, it is
 * all found and counted. Only what the study found is shown: the six names,
 * the lift of the strongest pair and the range of violations.
 */
export function ComplaintsScene() {
  const t = useTranslations('work.figures.nyc')
  const range = RANGE[useLocale() as Locale]
  const still = partsAt(STILL, range)
  const { drawn, set } = attributesOf(still)
  const root = useRef<HTMLDivElement>(null)
  const [from, to] = [NODES[STRONGEST[0]], NODES[STRONGEST[1]]]

  useEffect(() => {
    const el = root.current
    if (!el) return
    const { frame, lean, dispose } = drawParts(el, (time) => partsAt(time, range), STILL)
    const stop = playScene(el, { frame, lean, still: STILL }, el.closest<HTMLElement>('.work-card'))
    return () => {
      stop()
      dispose()
    }
  }, [range])

  return (
    <div ref={root} role="img" aria-label={t('alt')} data-scene="complaints" className="scene">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <g {...drawn('world')}>
            <rect x={20} y={GROUND} width={VIEW.w - 40} height={5} rx={2.5} className="scene-house" />
            {BUILDINGS.map(({ w, h }, index) => (
              <g key={index} {...drawn(`building-${index}`)}>
                <Building index={index} w={w} h={h} />
                {MARKED.includes(index as (typeof MARKED)[number]) ? (
                  <g {...drawn(`marked-${index}`)}>
                    <Building index={index} w={w} h={h} lit />
                  </g>
                ) : null}
              </g>
            ))}
            <rect {...drawn('search')} x={-2} y={GROUND - 104} width={4} height={116} rx={2} className="scene-scan" />

            {LINKS.map(({ a, b, weight }, index) => (
              <line key={index} data-part={`link-${index}`} x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[`link-${index}`].dash }} strokeWidth={weight} className="scene-link" />
            ))}
            <line data-part="strongest" data-accent x1={from.x} y1={from.y} x2={to.x} y2={to.y} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still.strongest.dash }} className="scene-link-strongest" />
            {DOTS.map((_, index) => (
              <circle key={index} {...drawn(`dot-${index}`)} r={4} className="scene-house-lit" />
            ))}
            {NODES.map((_, index) => (
              <g key={index} {...drawn(`kind-${index}`)}>
                <circle r={NODE_R} className="scene-house-lit" />
                {STRONGEST.includes(index as (typeof STRONGEST)[number]) ? <circle {...drawn(`hot-${index}`)} r={NODE_R} data-accent className="scene-ball" /> : null}
                <circle r={NODE_R * 0.36} className="scene-socket" />
              </g>
            ))}
          </g>
        </svg>
        {NODES.map(({ x, y }, index) => (
          <span key={index} className={index === 0 ? 'scene-name scene-name-top' : 'scene-name'} {...set(`name-${index}`, index === 0 ? { left: percent(x, VIEW.w), bottom: percent(VIEW.h - y + NAME_GAP, VIEW.h) } : { left: percent(x, VIEW.w), top: percent(y + NAME_GAP, VIEW.h) })}>
            {COMPLAINTS[index]}
          </span>
        ))}
        <span className="scene-lift" data-accent {...set('lift', { left: percent(to.x + (from.x - to.x) * LIFT_AT.along + LIFT_AT.beside, VIEW.w), top: percent(to.y + (from.y - to.y) * LIFT_AT.along, VIEW.h) })}>
          {t('strongest')}
        </span>
        <span className="scene-count-chip" {...set('count', { left: '50%', top: percent(GROUND + 30, VIEW.h) })}>
          <span data-part="count-text">{still['count-text'].text}</span>
        </span>
      </div>
    </div>
  )
}
