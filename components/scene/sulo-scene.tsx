'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import type { SceneLoading } from '@/components/scene/featured'
import { CAMPUS, SOURCES } from '@/components/scene/sulo-copy'
import { APPS, CAMPUS_AT, CORE, LINES, partsAt, SITES, STILL, TRACKS_IN, TRACKS_OUT, VIEW } from '@/components/scene/sulo-story'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

/** Artwork on a transparent ground: a laptop with a phone before it. */
const MOCKUP = { src: '/images/sulo/hero.png', width: 1720, height: 1070 }

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`

/** Every track with the name its trail and its ball go by. */
const TRACKS = [...TRACKS_IN.map((curve, index) => ({ curve, name: `in-${index}` })), ...TRACKS_OUT.map((curve, index) => ({ curve, name: `out-${index}` }))]

/** A campus site: a window with a bar and a few lines of its own, each site's a little different. */
const SITE = { w: 68, h: 44, r: 9 }
const SITE_LINES = [
  [30, 18, 24],
  [22, 30, 14],
  [26, 14, 30],
] as const

/** How far each layer goes with the pointer, in the drawing's units: what is far follows it, what is near goes against it. */
const DEPTH = { site: 2, app: -2, core: -4, photo: -5 } as const

/** The shells of the three apps, each drawn round its own middle: a browser window and two phones. */
const SHELLS = [
  { w: 76, h: 56, r: 10, lines: [-12, 26], detail: <path d="M-30 -14h60" className="scene-shell-rule" /> },
  { w: 40, h: 64, r: 9, lines: [-9, 18], detail: <circle cy={-22} r={2.5} className="scene-socket" /> },
  { w: 40, h: 64, r: 13, lines: [-9, 18], detail: <rect x={-8} y={-25} width={16} height={5} rx={2.5} className="scene-socket" /> },
] as const

function Shell({ index, lit }: { index: number; lit?: boolean }) {
  const { w, h, r, lines, detail } = SHELLS[index]
  return (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} />
      {detail}
      {lit
        ? Array.from({ length: LINES }, (_, line) => (
            // Each line is written from its left end.
            <g key={line} transform={`translate(${lines[0]} ${2 + line * 10})`}>
              <rect {...drawn(`line-${index}-${line}`)} y={-2} width={line ? lines[1] * 0.6 : lines[1]} height={4} rx={2} className="scene-socket" />
            </g>
          ))
        : null}
    </>
  )
}

/**
 * Sulo as a short story that plays over and over: three campus sites that
 * stand apart, Sulo reading all three into one place, its three forms lighting
 * up with what it gathered, and then the real thing, the mockup of its case
 * study. sulo-story.ts is the story, lib/scene/engine.ts runs it. As rendered
 * here, and without JavaScript, it is the mockup alone, which is the one part
 * of this a screen reader is told about.
 */
export function SuloScene({ name, loading }: { name: string; loading?: SceneLoading }) {
  const t = useTranslations('work.figures.sulo')
  const study = useTranslations('study')
  const apps = t.raw('apps') as string[]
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
    <div ref={root} data-scene="sulo" className="scene">
      <div className="scene-stage scene-stage-whole" {...set('stage')}>
        <div aria-hidden="true" className="scene-diagram" {...set('diagram')}>
          <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
            <g {...drawn('map')}>
              {TRACKS.map(({ curve, name }) => (
                <path key={name} d={pathOf(curve)} className="scene-track" />
              ))}
            </g>
            {TRACKS.map(({ curve, name }) => (
              <path key={name} data-part={`trail-${name}`} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[`trail-${name}`].dash }} className="scene-trail" />
            ))}
            {SITES.map((_, index) => (
              <g key={index} {...drawn(`site-${index}`)} data-depth={DEPTH.site} className="scene-house-lit">
                <rect x={-SITE.w / 2} y={-SITE.h / 2} width={SITE.w} height={SITE.h} rx={SITE.r} />
                <path d="M-26 -10h52" className="scene-shell-rule" />
                {SITE_LINES[index].map((length, line) => (
                  <rect key={line} x={-26} y={-3 + line * 7} width={length} height={3.5} rx={1.75} className="scene-socket" />
                ))}
              </g>
            ))}
            {APPS.map((_, index) => (
              <g key={index} {...drawn(`app-${index}`)} data-depth={DEPTH.app}>
                <g className="scene-house">
                  <Shell index={index} />
                </g>
                <g className="scene-house-lit" {...drawn(`lit-${index}`)}>
                  <Shell index={index} lit />
                </g>
              </g>
            ))}
            <g {...drawn('core')} data-depth={DEPTH.core} className="scene-house-lit">
              <rect x={-34} y={-28} width={68} height={56} rx={16} />
              <circle r={13} className="scene-socket" />
              <circle r={5} />
            </g>
            {TRACKS.map(({ name }) => (
              <g key={name} {...drawn(`ball-${name}`)}>
                <g {...drawn(`ball-body-${name}`)}>
                  <circle r={9} data-accent className="scene-ball" />
                  <rect x={-4.5} y={-3} width={2.600} height={6} rx={1.300} className="scene-eye" />
                  <rect x={1.900} y={-3} width={2.600} height={6} rx={1.300} className="scene-eye" />
                </g>
              </g>
            ))}
          </svg>
          <span className="scene-campus" {...set('campus', { left: percent(CAMPUS_AT.x, VIEW.w), top: percent(CAMPUS_AT.y, VIEW.h) })}>
            {CAMPUS}
          </span>
          <span className="scene-name scene-name-side" {...set('name-core', { left: percent(CORE.x + 42, VIEW.w), top: percent(CORE.y, VIEW.h) })}>
            {name}
          </span>
          {SITES.map(({ x, y }, index) => (
            <span key={index} className="scene-name scene-name-top" {...set(`name-site-${index}`, { left: percent(x, VIEW.w), bottom: percent(VIEW.h - y + 30, VIEW.h) })}>
              {SOURCES[index]}
            </span>
          ))}
          {APPS.map(({ x, y }, index) => (
            <span key={index} className="scene-name" {...set(`name-${index}`, { left: percent(x, VIEW.w), top: percent(y + 38, VIEW.h) })}>
              {apps[index]}
            </span>
          ))}
        </div>
        <div className="scene-photo" data-depth={DEPTH.photo} {...set('photo')}>
          <Image {...MOCKUP} loading={loading} alt={study('coverAlt', { title: name })} sizes="(min-width: 64rem) 40rem, 100vw" className="h-auto w-full" />
        </div>
      </div>
    </div>
  )
}
