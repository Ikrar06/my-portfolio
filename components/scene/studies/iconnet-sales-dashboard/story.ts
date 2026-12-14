import { sceneTiming } from '@/lib/motion/tokens'
import { headingOn, pointOn, type Curve, type Point } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'
import { alignedY, DOTS, DROP, ISLAND_REACH, KEY_Y, PIN, RAIL, RAIL_FROM, RAIL_TO, ROW, ROW_Y, SHEETS, SOCKET, TO_MAP } from './layout'

/**
 * The story of the ICONNET sales scene as a function of time. Six exports
 * stand apart, each with one customer somewhere in it. A ball, that
 * customer's application ID, runs along a rail through all six; each file
 * straightens as it comes, so the customer's row lies on the rail, and that
 * row lights. The six rows come down into one customer row, the ball settles
 * in its socket, and then rolls out onto a map of Sulawesi, which is drawn
 * with its customers round the place it lands. Nothing here touches the page.
 */
const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const SHEETS_IN = { first: 0.25, each: 0.1 }
const RAILS = 0.9
const NAMES = { utf: 0.95, csv: 1.05 }
const BORN = 1.4
const KEY = { from: 1.65, lasts: 1.7 }
const DROPS = { from: KEY.from + KEY.lasts + 0.05, lasts: 0.6 }
const STRIPS = { first: 4.1, each: 0.1, lasts: 0.5 }
const JOINED = STRIPS.first + STRIPS.each * (SHEETS.length - 1) + STRIPS.lasts
const MAP = { from: JOINED + 0.5, lasts: 0.9 }
const LANDED = MAP.from + MAP.lasts
/** The island lights from where the ball landed, outwards; each customer shows once the light has passed it. */
const LIT = { from: LANDED + 0.05, lasts: 1.1 }
const DOTS_IN = { after: 0.15, lasts: 0.4 }
const dotAt = ({ x, y }: Point) => LIT.from + DOTS_IN.after + (Math.hypot(x - PIN.x, y - PIN.y) / ISLAND_REACH) * LIT.lasts
const END = Math.max(...DOTS.map(dotAt)) + DOTS_IN.lasts
/** The finished map is looked at a little longer than the engine's rest. */
const LOOK = 1.4

export const LOOP = END + LOOK + rest + recede
/** A moment in the rest: every file read, the row joined, the customer on the map. */
export const STILL = END + (LOOK + rest) / 2
export const BEATS = { born: BORN, key: KEY.from, joined: JOINED, toMap: MAP.from, landed: LANDED, end: END } as const

/** When the ball, running along the rail, is over a sheet. The run is a swing, so this undoes it. */
export function reach(sheet: number): number {
  const share = (SHEETS[sheet].x - RAIL_FROM) / (RAIL_TO - RAIL_FROM)
  return KEY.from + (Math.acos(1 - 2 * share) / Math.PI) * KEY.lasts
}

/** When a sheet's row for the customer leaves it, and when it lands in the joined row. */
export const strip = (sheet: number) => ({ leaves: STRIPS.first + sheet * STRIPS.each, lands: STRIPS.first + sheet * STRIPS.each + STRIPS.lasts })

/** A name rises into its place as it appears. */
const named = (t: number, at: number) => {
  const shown = easeOut(along(t, at, 0.3))
  return { transform: `translate(-50%, -50%) translate(0px, ${n(6 * (1 - shown))}px)`, opacity: shown }
}

/** Where the ball is on one stretch of its way, and how much it is stretched by its speed. */
function run(track: Curve, t: number, from: number, lasts: number) {
  const share = along(t, from, lasts)
  const p = swing(share)
  return { at: pointOn(track, p), heading: headingOn(track, p), stretch: 0.18 * Math.sin(Math.PI * share), drawn: p }
}

function ball(t: number): Parts {
  const rail = run(RAIL, t, KEY.from, KEY.lasts)
  const drop = run(DROP, t, DROPS.from, DROPS.lasts)
  const out = run(TO_MAP, t, MAP.from, MAP.lasts)
  const now = t >= MAP.from ? out : t >= DROPS.from ? drop : rail
  const resting = t >= LANDED
  const place: Point = resting ? { x: PIN.x, y: PIN.y + bob(t, sceneTiming.bob.near, 2.8) } : now.at
  const born = plop(t, BORN, 0.25)
  const hit = give(t, DROPS.from + DROPS.lasts) + give(t, LANDED)
  const s = now.stretch
  return {
    ball: { transform: `${move(place.x, place.y)} ${size(born * (1 + hit * 0.08), born * (1 - hit * 0.1))}`, opacity: popped(born) },
    // Stretched along the way it runs, and the eyes kept upright.
    'ball-body': { transform: `${turn(now.heading)} ${size(1 + s, 1 / (1 + s))} ${turn(-now.heading)}` },
    'trail-rail': { dash: Math.round((1 - rail.drawn) * 1000) / 1000 },
    'trail-drop': { dash: Math.round((1 - drop.drawn) * 1000) / 1000 },
    'trail-map': { dash: Math.round((1 - out.drawn) * 1000) / 1000 },
  }
}

function sheets(t: number): Parts {
  const parts: Parts = {}
  SHEETS.forEach(({ x, turn: tilt }, index) => {
    const reached = reach(index)
    const stands = plop(t, SHEETS_IN.first + index * SHEETS_IN.each)
    // Straightened just before the ball comes, so the customer's row lies on the rail.
    const lined = swing(along(t, reached - 0.5, 0.4))
    const drift = bob(t, sceneTiming.bob.near, 2.4 + index * 0.35, index / 6) * (1 - lined)
    const sent = give(t, reached)
    const y = mix(KEY_Y, alignedY(index), lined) + drift
    parts[`sheet-${index}`] = { transform: `${move(x, y)} ${turn(tilt * (1 - lined))} ${size(stands * (1 + sent * 0.05), stands * (1 - sent * 0.06))}`, opacity: popped(stands) }
    parts[`sheet-lit-${index}`] = { opacity: easeOut(along(t, reached, 0.2)) }
    parts[`match-${index}`] = { opacity: easeOut(along(t, reached, 0.2)) }

    const { leaves, lands } = strip(index)
    const share = along(t, leaves, STRIPS.lasts)
    const down = easeInOut(share)
    // The row keeps its own size on the way down; the part of the customer row it becomes swells up as it lands.
    parts[`strip-${index}`] = { transform: move(x, mix(KEY_Y, ROW_Y, down)), opacity: share > 0 && share < 1 ? 1 : 0 }
    const filled = plop(t, lands, 0.35)
    parts[`segment-${index}`] = { transform: `${move(x, ROW_Y)} ${size(filled)}`, opacity: popped(filled) }
  })
  return parts
}

function map(t: number): Parts {
  const lit = easeInOut(along(t, LIT.from, LIT.lasts))
  const parts: Parts = {
    island: { opacity: easeOut(along(t, 0.3, 0.5)) },
    'island-lit': { transform: `${move(PIN.x, PIN.y)} ${size(lit)}` },
  }
  DOTS.forEach((dot, index) => {
    const there = plop(t, dotAt(dot), DOTS_IN.lasts)
    parts[`dot-${index}`] = { transform: `${move(dot.x, dot.y)} ${size(there)}`, opacity: popped(there) }
  })
  return parts
}

/** The name of the key steps aside while the six rows come down through it, and comes back once they are in. */
function keyName(t: number) {
  const name = named(t, KEY.from + 0.2)
  const away = easeOut(along(t, STRIPS.first - 0.25, 0.2)) * (1 - easeOut(along(t, JOINED, 0.3)))
  return { ...name, opacity: name.opacity * (1 - away) }
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const joined = give(t, JOINED) + give(t, DROPS.from + DROPS.lasts) * 0.5
  const row = easeOut(along(t, 0.55, 0.5))
  return rounded({
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    rails: { opacity: easeOut(along(t, RAILS, 0.4)) },
    row: { transform: `${move((ROW.from + ROW.to) / 2, ROW_Y)} ${size(mix(0.92, 1, row) * (1 + joined * 0.02), 1 - joined * 0.1)}`, opacity: row },
    socket: { transform: `${move(SOCKET.x, SOCKET.y)} ${size(1 + give(t, DROPS.from + DROPS.lasts) * 0.15)}` },
    ...sheets(t),
    ...map(t),
    ...ball(t),
    'name-utf': named(t, NAMES.utf),
    'name-csv': named(t, NAMES.csv),
    'name-key': keyName(t),
    'name-view': named(t, JOINED + 0.15),
    'name-map': named(t, LANDED + 0.4),
  })
}
