'use client'

import { useLocale } from 'next-intl'
import { useEffect, useId, useRef } from 'react'
import { ALT, EQUATION, NAMES } from '@/components/scene/studies/dehazing-dcp-from-scratch/copy'
import { ATMOSPHERE, BARS, BUILDINGS, CELLS, CHANNELS, DARK, GROUND, IMAGE, ink, LEAST, MAP, MAP_SIZE, PATCH, STRIPES, tileAt, transmission, VEILS, VIEW } from '@/components/scene/studies/dehazing-dcp-from-scratch/layout'
import { partsAt, STILL } from '@/components/scene/studies/dehazing-dcp-from-scratch/story'
import type { Locale } from '@/i18n/routing'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
/** A tile's colour: as much ink over the quiet step as its value asks, from tokens only. */
const tint = (value: number) => ({ fill: `color-mix(in oklab, var(--fg) ${ink(value)}%, var(--scene-dim))` })
const TILE = MAP.tile
/** The patch, well inside its cell, so at the image's round corners it stays clear of the edge. */
const PATCH_SIDE = PATCH - 16
/** Where the equation stands: centred over the drawing, clear of the card's top edge. */
const EQUATION_AT = 60
const IMAGE_MIDDLE = IMAGE.x + IMAGE.size / 2
const MAP_MIDDLE = MAP.x + MAP_SIZE / 2
const BAR_X = CHANNELS.map((_, index) => BARS.x + (index - 1) * (BARS.w + BARS.gap))

/** A stripe of the smoothed map: square where it meets its neighbours, round at the map's outer corners. */
function stripe(top: number, index: number) {
  const { x, r } = MAP
  const h = MAP_SIZE / STRIPES.length
  const w = MAP_SIZE
  const first = index === 0
  const last = index === STRIPES.length - 1
  const up = first ? `M${x} ${top + r}A${r} ${r} 0 0 1 ${x + r} ${top}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${top + r}` : `M${x} ${top}H${x + w}`
  const down = last ? `V${top + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${top + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${top + h - r}Z` : `V${top + h + 0.5}H${x}Z`
  return up + down
}

/** Windows, a column every 8 units and a floor every 13, clear of the edges. */
function windowsOf(w: number, h: number) {
  const columns = Math.max(1, Math.floor((w - 6) / 8))
  const left = -((columns - 1) * 8) / 2 - 2
  return Array.from({ length: Math.floor((h - 14) / 13) }, (_, floor) => Array.from({ length: columns }, (__, column) => ({ x: left + column * 8, y: -h + 8 + floor * 13 }))).flat()
}

/** The image: a sky, a city on its ground, and the haze over it in veils from the top. */
function Picture() {
  const { x, y, size, r } = IMAGE
  const bottom = y + size
  // The haze is clipped to the image's round corners: it is lighter than the card it stands on.
  const clip = `dehaze-${useId().replace(/[^\w-]/g, '')}`
  return (
    <g {...drawn('frame')} className="dehaze-picture">
      <clipPath id={clip}>
        <rect x={x} y={y} width={size} height={size} rx={r} />
      </clipPath>
      <rect x={x} y={y} width={size} height={size} rx={r} className="scene-house" />
      {BUILDINGS.map(({ w, h }, index) => (
        <g key={index} {...drawn(`building-${index}`)} className="scene-house-lit">
          <rect x={-w / 2} y={-h} width={w} height={h + 2} rx={4} />
          {windowsOf(w, h).map((place) => (
            <rect key={`${place.x} ${place.y}`} x={place.x} y={place.y} width={4} height={6} rx={1.5} className="scene-socket" />
          ))}
        </g>
      ))}
      <path d={`M${x} ${GROUND}H${x + size}V${bottom - r}A${r} ${r} 0 0 1 ${x + size - r} ${bottom}H${x + r}A${r} ${r} 0 0 1 ${x} ${bottom - r}Z`} className="scene-house-lit" />
      <g clipPath={`url(#${clip})`}>
        {VEILS.map(({ height }, index) => (
          <rect key={index} {...drawn(`veil-${index}`)} x={x} y={y} width={size} height={height} className="dehaze-veil" />
        ))}
      </g>
    </g>
  )
}

/** The map: empty places for its tiles, a tile of the dark channel for each patch, the transmission over it, and the smoothed transmission over that. */
function Tiles() {
  return (
    <>
      <g {...drawn('map-base')} className="dehaze-slot">
        {Array.from({ length: CELLS }, (_, cell) => {
          const { x, y } = tileAt(cell)
          return <rect key={cell} x={x - TILE / 2 + 1} y={y - TILE / 2 + 1} width={TILE - 2} height={TILE - 2} rx={MAP.r - 1} />
        })}
      </g>
      <g className="dehaze-picture">
      {Array.from({ length: CELLS }, (_, cell) => (
        <g key={cell} {...drawn(`tile-${cell}`)}>
          <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE} rx={MAP.r} style={tint(DARK[cell])} />
        </g>
      ))}
      <g {...drawn('map-t')}>
        {Array.from({ length: CELLS }, (_, cell) => {
          const { x, y } = tileAt(cell)
          return <rect key={cell} x={x - TILE / 2} y={y - TILE / 2} width={TILE} height={TILE} rx={MAP.r} style={tint(transmission(cell))} />
        })}
      </g>
      <g {...drawn('map-smooth')}>
        {STRIPES.map(({ y, t }, index) => (
          <path key={index} d={stripe(MAP.y + y, index)} style={tint(t)} />
        ))}
      </g>
      </g>
    </>
  )
}

/** The three channels of the first patch, each a bar from its base; the least of them marked. */
function Channels() {
  return (
    <>
      {CHANNELS.map((_, index) => (
        <g key={index} transform={`translate(${BAR_X[index]} ${BARS.base})`}>
          <g {...drawn(`bar-${index}`)}>
            <rect x={-BARS.w / 2} y={-BARS.height} width={BARS.w} height={BARS.height} rx={BARS.w / 2} className="scene-house-lit" />
            {index === LEAST ? <rect {...drawn('bar-least')} x={-BARS.w / 2} y={-BARS.height} width={BARS.w} height={BARS.height} rx={BARS.w / 2} data-accent className="scene-ball" /> : null}
          </g>
        </g>
      ))}
    </>
  )
}

/**
 * The dehazing study as a short story that plays over and over: haze settles
 * over a city, a patch reads its dark channel into a map, the brightest tile
 * gives the atmospheric light, the map becomes the transmission and is
 * smoothed by the guided filter, and the haze lifts. story.ts is the story,
 * lib/scene/engine.ts runs it. As rendered here, and without JavaScript, the
 * haze has been lifted and the map that lifted it stands beside the image.
 */
export function Scene({ name }: { name: string }) {
  const alt = ALT[useLocale() as Locale]
  const root = useRef<HTMLDivElement>(null)
  const atmosphere = tileAt(ATMOSPHERE)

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
    <div ref={root} role="img" aria-label={alt} data-name={name} data-scene="dehazing-dcp-from-scratch" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <Picture />
          <Tiles />
          <Channels />
          <g {...drawn('patch')}>
            <rect x={-PATCH_SIDE / 2} y={-PATCH_SIDE / 2} width={PATCH_SIDE} height={PATCH_SIDE} rx={MAP.r + 4} data-accent className="dehaze-patch" />
          </g>
          <g {...drawn('cursor')}>
            <rect x={-(TILE + 8) / 2} y={-(TILE + 8) / 2} width={TILE + 8} height={TILE + 8} rx={MAP.r + 4} data-accent className="dehaze-patch" />
          </g>
        </svg>
        <span className="scene-count-chip dehaze-equation" {...set('equation', { left: '50%', top: percent(EQUATION_AT, VIEW.h) })}>
          {EQUATION}
        </span>
        <span className="scene-lift" data-accent {...set('atmosphere', { left: percent(atmosphere.x, VIEW.w), top: percent(atmosphere.y - 54, VIEW.h) })}>
          {NAMES.atmosphere}
        </span>
        <span className="scene-count-chip" {...set('filter', { left: percent(MAP_MIDDLE, VIEW.w), top: percent(MAP.y + MAP_SIZE + 10, VIEW.h), transformOrigin: '50% 50%' })}>
          {NAMES.filter}
        </span>
        {(
          [
            ['name-i', NAMES.hazy, IMAGE_MIDDLE, IMAGE.y + IMAGE.size + 12],
            ['name-j', NAMES.clear, IMAGE_MIDDLE, IMAGE.y + IMAGE.size + 12],
            ['name-dark', NAMES.dark, MAP_MIDDLE, MAP.y + MAP_SIZE + 10],
            ['name-t', NAMES.transmission, MAP_MIDDLE, MAP.y + MAP_SIZE + 10],
          ] as const
        ).map(([part, word, x, y]) => (
          <span key={part} className="scene-name" {...set(part, { left: percent(x, VIEW.w), top: percent(y, VIEW.h) })}>
            {word}
          </span>
        ))}
      </div>
    </div>
  )
}
