import { VIOLATIONS } from '@/components/scene/complaints-copy'
import { sceneTiming } from '@/lib/motion/tokens'
import { move, n, popped, rounded, size, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The story of the NYC 311 scene as a function of time. A street of buildings
 * stands up; complaints leave their windows and gather in six kinds above
 * them; the kinds turn out to be joined, one pair more than any other; and
 * when the street is searched for buildings with the whole pattern, those
 * light up and the number that was found for them is counted out. Nothing
 * here touches the page.
 */
export const VIEW = { w: 400, h: 480 } as const

/** The six kinds on a ring, the first at the top, going clockwise. */
const RING = { x: 200, y: 168, rx: 112, ry: 104 }
export const NODES = Array.from({ length: 6 }, (_, index) => {
  const angle = ((-90 + index * 60) * Math.PI) / 180
  return { x: Math.round(RING.x + RING.rx * Math.cos(angle)), y: Math.round(RING.y + RING.ry * Math.sin(angle)) }
})
export const NODE_R = 13
/** The pair with the highest lift in the study: Paint/Plaster and Door/Window. */
export const STRONGEST = [3, 5] as const
/** Where its lift is written: this far from the second of them towards the first, and beside the line, clear of the nodes and names on the left. */
export const LIFT_AT = { along: 0.68, beside: 42 } as const
/** Every other pair once, in the order they are drawn, each with its own weight of line. */
const WEIGHTS = [1.5, 3, 2, 4] as const
export const LINKS = NODES.flatMap((_, a) => NODES.slice(a + 1).map((__, offset) => [a, a + 1 + offset] as const))
  .filter(([a, b]) => a !== STRONGEST[0] || b !== STRONGEST[1])
  .map(([a, b], index) => ({ a, b, weight: WEIGHTS[(a * 3 + b + index) % WEIGHTS.length] }))

/** The street: where each building stands, how wide and how tall, and which of them have the whole pattern. */
export const GROUND = 424
const HEIGHTS = [46, 70, 38, 86, 54, 76, 42, 64, 50] as const
export const BUILDINGS = HEIGHTS.map((h, index) => ({ x: 44 + index * 39, w: 30, h }))
export const MARKED = [1, 3, 6] as const

/** Complaints: which building each leaves and which kind it joins. */
export const DOTS = Array.from({ length: 18 }, (_, index) => ({ from: (index * 4 + 2) % BUILDINGS.length, to: index % NODES.length }))

const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const RISE = { first: 0.15, each: 0.07 }
const KINDS = { first: 1.2, each: 0.14 }
const FLIGHT = { first: 1.55, each: 0.1, lasts: 0.8 }
const NAMES = { first: 2.7, each: 0.08 }
const JOIN = { first: 3.5, each: 0.075, lasts: 0.45 }
const STRONG = 4.75
const LIFT = STRONG + 0.5
const SEARCH = { from: 6.0, lasts: 1.3 }
const COUNT = { plop: 7.3, from: 7.45, lasts: 1.0 }
const END = COUNT.from + COUNT.lasts + 0.1

export const ROUND = END + rest + recede
/** A moment in the rest: everything found, everything counted. */
export const STILL = END + rest / 2

/** The camera starts on the street and draws back as the complaints go up. */
const CAMERA = { zoom: 1.45, from: 1.0, lasts: 1.7, lift: -250 }

const landed = (dot: number) => FLIGHT.first + dot * FLIGHT.each + FLIGHT.lasts
/** How far the search has got along the street, in units. */
const searched = (t: number) => mix(BUILDINGS[0].x - 30, BUILDINGS[BUILDINGS.length - 1].x + 30, easeInOut(along(t, SEARCH.from, SEARCH.lasts)))
/** When the search reaches a building. */
const reached = (building: number) => {
  const { x } = BUILDINGS[building]
  // The search is eased, so the moment is found rather than worked out.
  for (let t = SEARCH.from; t < SEARCH.from + SEARCH.lasts; t += 0.02) if (searched(t) >= x) return t
  return SEARCH.from + SEARCH.lasts
}
const REACHED = MARKED.map(reached)

/** The two numbers of the range as far as they have been counted. */
export function counted(t: number): readonly [number, number] {
  const share = easeOut(along(t, COUNT.from, COUNT.lasts))
  return [Math.round(mix(1, VIOLATIONS.low, share)), Math.round(mix(2, VIOLATIONS.high, share))]
}

/** Everything the scene writes at `t` seconds; `range` writes the two numbers in the visitor's language. */
export function partsAt(time: number, range: (low: number, high: number) => string): Parts {
  const t = time % ROUND
  const back = easeInOut(along(t, CAMERA.from, CAMERA.lasts))
  const z = mix(CAMERA.zoom, 1, back)
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, ROUND - recede, recede - 0.05))) },
    world: { transform: `${move((VIEW.w / 2) * (1 - z), CAMERA.lift * (1 - back))} scale(${Math.round(z * 1000) / 1000})` },
  }

  BUILDINGS.forEach(({ x }, index) => {
    const mark = MARKED.indexOf(index as (typeof MARKED)[number])
    const hit = mark < 0 ? 0 : give(t, REACHED[mark])
    const up = plop(t, RISE.first + index * RISE.each, 0.45)
    parts[`building-${index}`] = { transform: `${move(x, GROUND)} ${size(1 + hit * 0.08, up * (1 - hit * 0.1))}`, opacity: popped(up) }
    if (mark >= 0) parts[`marked-${index}`] = { opacity: easeOut(along(t, REACHED[mark], 0.2)) }
  })
  const searching = along(t, SEARCH.from, SEARCH.lasts)
  parts.search = { transform: move(searched(t), 0), opacity: Math.min(1, Math.sin(Math.PI * searching) * 4) }

  NODES.forEach(({ x, y }, index) => {
    const mine = DOTS.map((dot, at) => ({ ...dot, at })).filter((dot) => dot.to === index)
    const caught = mine.filter((dot) => t >= landed(dot.at)).length
    const swell = mine.reduce((sum, dot) => sum + give(t, landed(dot.at)), 0)
    const grown = plop(t, KINDS.first + index * KINDS.each) * (0.7 + 0.1 * caught + 0.16 * swell)
    parts[`kind-${index}`] = { transform: `${move(x, y + bob(time, sceneTiming.bob.near * 0.6, 2.4 + index * 0.3, index / 6))} ${size(grown)}`, opacity: popped(grown) }
    const named = easeOut(along(t, NAMES.first + index * NAMES.each, 0.3))
    parts[`name-${index}`] = { transform: `translate(-50%, ${n(6 * (1 - named))}px)`, opacity: named }
  })
  for (const index of STRONGEST) parts[`hot-${index}`] = { opacity: easeOut(along(t, STRONG + 0.3, 0.3)) }

  DOTS.forEach(({ from, to }, index) => {
    const share = along(t, FLIGHT.first + index * FLIGHT.each, FLIGHT.lasts)
    const start = BUILDINGS[from]
    // Out of a window, sideways slowly and upwards fast, into its kind.
    const x = mix(start.x, NODES[to].x, swing(share))
    const y = mix(GROUND - start.h + 12, NODES[to].y, easeInOut(share))
    parts[`dot-${index}`] = { transform: `${move(x, y)} ${size(Math.min(1, share * 6))}`, opacity: share > 0 && share < 1 ? 1 : 0 }
  })

  LINKS.forEach((_, index) => (parts[`link-${index}`] = { dash: Math.round((1 - easeOut(along(t, JOIN.first + index * JOIN.each, JOIN.lasts))) * 1000) / 1000 }))
  parts.strongest = { dash: Math.round((1 - easeInOut(along(t, STRONG, 0.55))) * 1000) / 1000 }
  const lift = plop(t, LIFT)
  parts.lift = { transform: `translate(-50%, -50%) scale(${n(lift)})`, opacity: popped(lift) }

  const count = plop(t, COUNT.plop)
  const [low, high] = counted(t)
  parts.count = { transform: `translate(-50%, -50%) translate(0px, ${n(bob(time, sceneTiming.bob.near * 0.6, 3.2))}px) scale(${n(count)})`, opacity: popped(count) }
  parts['count-text'] = { text: range(low, high) }
  return rounded(parts)
}
