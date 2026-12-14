import { ATMOSPHERE, BUILDINGS, CELLS, GROUND, CHANNELS, LEAST, patchAt, tileAt, VEILS } from '@/components/scene/studies/dehazing-dcp-from-scratch/layout'
import { sceneTiming } from '@/lib/motion/tokens'
import { at, type Point } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, type Parts } from '@/lib/scene/draw'
import { along, bob, clamp, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

export { ATMOSPHERE, CELLS, DARK, VEILS } from '@/components/scene/studies/dehazing-dcp-from-scratch/layout'

/**
 * The story of the dehazing scene as a function of time. A small city stands
 * up and haze settles over it, thicker the further away. A patch goes over the
 * hazy image from the near city to the far sky; in the first patch the three
 * colour channels are read and the least of them kept, and that least, the
 * dark channel, is laid as a tile of a map, then the same for every patch. The
 * brightest tile gives the atmospheric light A; the map turns into the
 * transmission t, the guided filter smooths it, and with it the haze is lifted
 * off the image, the near city first. Nothing here touches the page.
 */
const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const CITY = { first: 0.15, each: 0.05, lasts: 0.45 }
const HAZE = { from: 0.95, lasts: 1.0 }
const EQUATION = 1.35
const PATCH = 2.1
const BARS = { first: 2.4, each: 0.08, lasts: 0.4, least: 3.0, fold: 3.15, gone: 3.6 }
const FIRST_TILE = 3.55
const SCAN = { first: 3.95, step: 0.17, move: 0.11 }
const SCANNED = SCAN.first + (CELLS - 1) * SCAN.step
const FIND = { from: SCANNED + 0.3, lasts: 0.4 }
const FOUND = FIND.from + FIND.lasts
const AWAY = FOUND + 0.55
const INVERT = { from: FOUND + 1.0, lasts: 0.5 }
const FILTER = { from: INVERT.from + INVERT.lasts + 0.35, lasts: 0.6 }
const LIFT = { from: FILTER.from + FILTER.lasts + 0.45, each: 0.05, lasts: 0.6 }
const LIFTED = LIFT.from + (VEILS.length - 1) * LIFT.each + LIFT.lasts
const END = LIFTED + 0.2
/** The clear city is what the round was for, so it is looked at a little longer than the engine's rest. */
const LOOK = 1.2

export const LOOP = END + LOOK + rest + recede
/** A moment in the rest: the haze lifted, the map and A that lifted it beside it. */
export const STILL = END + (LOOK + rest) / 2
/** When the beats that carry the meaning begin. */
export const BEATS = { found: FOUND, invert: INVERT.from, filter: FILTER.from, lift: LIFT.from } as const

/** When the patch comes to rest on a cell of the image, and so when its tile is laid. */
export const arrives = (cell: number) => (cell === 0 ? FIRST_TILE : SCAN.first + (cell - 1) * SCAN.step + SCAN.move)

/** Where the patch is, in the image or, as `place` says, on the map. */
function patchPlace(t: number, place: (cell: number) => Point): Point {
  const between = (from: Point, to: Point, share: number) => at(mix(from.x, to.x, share), mix(from.y, to.y, share))
  if (t >= FIND.from) return between(place(CELLS - 1), place(ATMOSPHERE), easeInOut(along(t, FIND.from, FIND.lasts)))
  const step = Math.floor((t - SCAN.first) / SCAN.step)
  if (step < 0) return place(0)
  if (step >= CELLS - 1) return place(CELLS - 1)
  const share = along(t - SCAN.first - step * SCAN.step, 0, SCAN.move)
  return between(place(step), place(step + 1), easeInOut(share))
}

/**
 * The patch over the image, there from the first patch until A has been
 * found, and its echo on the map, which stays on the tile where A was read.
 */
function patches(parts: Parts, t: number) {
  const landed = Array.from({ length: CELLS }, (_, cell) => give(t, arrives(cell))).reduce((sum, value) => sum + value, 0) + give(t, FOUND)
  const pressed = 1 + 0.05 * landed
  // Grown in without overshoot, so the patch never runs over the edge of the image.
  const grown = easeOut(along(t, PATCH, 0.35))
  for (const [name, place, stays] of [['patch', patchAt, false], ['cursor', tileAt, true]] as const) {
    const { x, y } = patchPlace(t, place)
    const there = stays ? grown : grown * (1 - easeExit(along(t, AWAY, 0.3)))
    parts[name] = { transform: `${move(x, y)} ${size(mix(0.6, 1, grown) * pressed)}`, opacity: there }
  }
}

/** The three channels of the first patch rise, the least is marked, the others fold down to it, and all go to the map. */
function channels(parts: Parts, t: number) {
  const fold = swing(along(t, BARS.fold, 0.35))
  const gone = easeExit(along(t, BARS.gone, 0.3))
  CHANNELS.forEach((value, index) => {
    const up = plop(t, BARS.first + index * BARS.each, BARS.lasts)
    const height = mix(value, CHANNELS[LEAST], fold) * up * (1 - gone)
    parts[`bar-${index}`] = { transform: size(1, Math.max(height, 0)), opacity: popped(up) * (1 - gone) }
  })
  parts['bar-least'] = { opacity: easeOut(along(t, BARS.least, 0.2)) * (1 - gone) }
}

function map(parts: Parts, t: number) {
  for (let cell = 0; cell < CELLS; cell += 1) {
    const { x, y } = tileAt(cell)
    // Laid without overshoot, so a tile never runs into its neighbours.
    const laid = easeOut(along(t, arrives(cell), 0.3))
    parts[`tile-${cell}`] = { transform: `${move(x, y)} ${size(mix(0.6, 1, laid))}`, opacity: laid }
  }
  parts['map-t'] = { opacity: easeInOut(along(t, INVERT.from, INVERT.lasts)) }
  parts['map-smooth'] = { opacity: easeInOut(along(t, FILTER.from, FILTER.lasts)) }
  parts['map-base'] = { opacity: easeOut(along(t, PATCH - 0.3, 0.4)) }
  const named = plop(t, FOUND + 0.1)
  parts.atmosphere = { transform: `translate(-50%, -50%) translate(0px, ${n(bob(t, sceneTiming.bob.near * 0.6, 3.1))}px) scale(${n(named)})`, opacity: popped(named) }
}

/** Names set in type: what the image and the map are called as they change, and the steps that change them. */
function names(parts: Parts, t: number) {
  const rise = (from: number) => {
    const shown = easeOut(along(t, from, 0.3))
    return { transform: `translate(-50%, ${n(6 * (1 - shown))}px)`, opacity: shown }
  }
  const swap = (from: number, to: number) => {
    // The old name is gone before the new one comes, so the two never stand over each other.
    const before = rise(from)
    const gone = easeExit(along(t, to, 0.2))
    const after = easeOut(along(t, to + 0.2, 0.3))
    return [{ ...before, opacity: before.opacity * (1 - gone) }, { transform: `translate(-50%, ${n(-6 * (1 - after))}px)`, opacity: after }]
  }
  ;[parts['name-i'], parts['name-j']] = swap(HAZE.from + 0.5, LIFT.from + 0.5)
  ;[parts['name-dark'], parts['name-t']] = swap(FIRST_TILE, INVERT.from)
  const equation = plop(t, EQUATION)
  parts.equation = { transform: `translate(-50%, -50%) scale(${n(equation)})`, opacity: popped(equation) }
  // The guided filter is named in the map's own place for as long as it works on it, and t(x) comes back after.
  const filter = plop(t, FILTER.from - 0.1) * (1 - easeExit(along(t, LIFT.from + 0.4, 0.3)))
  parts.filter = { transform: `translate(-50%, 0px) scale(${n(filter)})`, opacity: popped(filter) }
  parts['name-t'] = { ...parts['name-t'], opacity: (parts['name-t'].opacity ?? 0) * (1 - clamp(filter * 3)) }
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    frame: { opacity: easeOut(along(t, 0.05, 0.3)) },
  }
  BUILDINGS.forEach(({ x, w }, index) => {
    const up = plop(t, CITY.first + index * CITY.each, CITY.lasts)
    parts[`building-${index}`] = { transform: `${move(x + w / 2, GROUND)} ${size(1, up)}`, opacity: popped(up) }
  })
  // The haze settles from the far sky down and lifts from the near city up.
  const settled = easeInOut(along(t, HAZE.from, HAZE.lasts))
  VEILS.forEach(({ opacity }, index) => {
    const lifted = easeInOut(along(t, LIFT.from + (VEILS.length - 1 - index) * LIFT.each, LIFT.lasts))
    parts[`veil-${index}`] = { opacity: opacity * settled * (1 - 0.94 * lifted) }
  })
  patches(parts, t)
  channels(parts, t)
  map(parts, t)
  names(parts, t)
  return rounded(parts)
}
