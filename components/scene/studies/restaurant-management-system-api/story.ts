import { STATES } from '@/components/scene/studies/restaurant-management-system-api/copy'
import { sceneTiming } from '@/lib/motion/tokens'
import { at, headingOn, pointOn, type Curve, type Point } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, clamp, easeExit, easeOut, give, plop, swing } from '@/lib/scene/shape'

/**
 * The story of the restaurant API's scene as a function of time. An order is
 * placed at a table and becomes a ball that walks the server's state machine
 * one state at a time. Once it is CONFIRMED its table is OCCUPIED; it tries a
 * short cut from CONFIRMED to READY and is turned back at a gate, because the
 * server rejects a skipped state; it then goes the long way down to COMPLETED,
 * and the table is AVAILABLE again. Nothing here touches the page.
 */
export const VIEW = { w: 448, h: 404 } as const
const COLUMN = 152
export const NODES: readonly Point[] = STATES.map((_, index) => at(COLUMN, 82 + index * 66))
export const TABLE = at(348, 120)

/** From the table to PENDING, over the top and down into it. */
export const TRACK_IN: Curve = [TABLE, at(272, TABLE.y), at(COLUMN, 36), NODES[0]]
/** From each state to the next. */
export const STEPS: readonly Curve[] = NODES.slice(1).map((to, index) => {
  const from = NODES[index]
  return [from, at(from.x, from.y + 22), at(to.x, to.y - 22), to]
})
/** The short cut from CONFIRMED to READY that is never taken to its end. */
export const SPUR: Curve = [NODES[1], at(230, NODES[1].y + 20), at(230, NODES[3].y - 20), NODES[3]]
export const GATE = pointOn(SPUR, 0.5)
/** Where reviews are unlocked once the order is COMPLETED, along a line from it. */
export const LOCK = at(282, NODES[NODES.length - 1].y)
/** How far down the short cut the ball lies against the gate. */
const STOP = 0.42

const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const TABLE_UP = 0.15
const STAND = { first: 0.35, each: 0.1 }
const MAP = 0.8
const NAMES = { first: 0.9, each: 0.08 }
const TICKET = { plop: 1.3, gone: 2.3 }
export const BORN = TICKET.gone
export const LEAVES = 2.85
const IN_LASTS = 0.95
const STEP_LASTS = 0.5
/** When the ball leaves each state for the next. */
const STEP_LEAVES = [4.3, 6.85, 7.75, 8.65] as const
export const SKIP = { leaves: 5.25, hits: 5.7, back: 6.3 } as const
const FREED = 0.1
const END = STEP_LEAVES[3] + STEP_LASTS + 0.5

export const LOOP = END + rest + recede
/** A moment in the rest: every state taken, the skip refused, the table free again. */
export const STILL = END + rest / 2

/** When the ball reaches a state. */
export const arrives = (state: number) => (state === 0 ? LEAVES + IN_LASTS : STEP_LEAVES[state - 1] + STEP_LASTS)

type Ball = Point & { turn: number; stretch: number; landed: number }

/** On its way along a curve, from rest to rest: turned the way it goes only while it moves, so it never snaps round. */
function moving(curve: Curve, q: number, reverse = false): Omit<Ball, 'landed'> {
  const p = swing(q)
  const heading = headingOn(curve, p) + (reverse ? 180 : 0)
  const moved = clamp(Math.min(q, 1 - q) * 6)
  return { ...pointOn(curve, p), turn: (((heading - 90 + 540) % 360) - 180) * moved, stretch: 0.2 * Math.sin(Math.PI * q) }
}

/** Down the short cut faster and faster, against the gate, and slowly back up. */
function skipping(t: number): Omit<Ball, 'landed'> {
  if (t < SKIP.hits) {
    const q = along(t, SKIP.leaves, SKIP.hits - SKIP.leaves)
    const p = STOP * q ** 1.6
    return { ...pointOn(SPUR, p), turn: (headingOn(SPUR, p) - 90) * clamp(q * 6), stretch: 0.2 * q }
  }
  const q = along(t, SKIP.hits, SKIP.back - SKIP.hits)
  const p = STOP * (1 - swing(q))
  return { ...pointOn(SPUR, p), turn: (headingOn(SPUR, p) + 90) * clamp(Math.min(q, 1 - q) * 6), stretch: 0.15 * Math.sin(Math.PI * q) }
}

const resting = (point: Point, landed: number): Ball => ({ ...point, turn: 0, stretch: 0, landed })

/** Where the ball is at `t`, and when it last came to rest. */
export function ballAt(t: number): Ball {
  if (t < LEAVES) return resting(TABLE, BORN)
  if (t < arrives(0)) return { ...moving(TRACK_IN, along(t, LEAVES, IN_LASTS)), landed: BORN }
  if (t < STEP_LEAVES[0]) return resting(NODES[0], arrives(0))
  if (t < SKIP.leaves) return t < arrives(1) ? { ...moving(STEPS[0], along(t, STEP_LEAVES[0], STEP_LASTS)), landed: arrives(0) } : resting(NODES[1], arrives(1))
  if (t < SKIP.back) return { ...skipping(t), landed: SKIP.hits }
  for (let step = 1; step < STEPS.length; step += 1) {
    if (t < STEP_LEAVES[step]) return resting(NODES[step], step === 1 ? SKIP.back : arrives(step))
    if (t < arrives(step + 1)) return { ...moving(STEPS[step], along(t, STEP_LEAVES[step], STEP_LASTS)), landed: arrives(step) }
  }
  return resting(NODES[NODES.length - 1], arrives(NODES.length - 1))
}

const dash = (share: number) => Math.round((1 - share) * 1000) / 1000

function ball(parts: Parts, t: number) {
  const here = ballAt(t)
  const born = plop(t, BORN, 0.35)
  const flat = give(t, here.landed) * 0.22
  const squash = here.stretch ? { x: 1 / (1 + here.stretch), y: 1 + here.stretch } : { x: 1 / (1 - flat), y: 1 - flat }
  parts.ball = { transform: `${move(here.x, here.y)} ${size(born)}`, opacity: popped(born) }
  parts['ball-body'] = { transform: `${turn(here.turn)} ${size(squash.x, squash.y)}` }
}

/** The table, OCCUPIED from CONFIRMED until COMPLETED, and the word for each. */
function table(parts: Parts, t: number) {
  const up = plop(t, TABLE_UP)
  const busy = easeOut(along(t, arrives(1), 0.25)) * (1 - easeOut(along(t, arrives(4) + FREED, 0.3)))
  const hit = give(t, arrives(1)) + give(t, arrives(4) + FREED) + give(t, LEAVES) * 0.5
  parts.table = { transform: `${move(TABLE.x, TABLE.y)} ${size(up * (1 + hit * 0.05), up * (1 - hit * 0.07))}`, opacity: popped(up) }
  parts['table-lit'] = { opacity: busy }
  const named = easeOut(along(t, NAMES.first, 0.3))
  parts['table-free'] = { opacity: named * (1 - busy) }
  parts['table-busy'] = { opacity: named * busy }
}

/** The order's number over the table, until it is the ball. */
function ticket(parts: Parts, t: number) {
  const there = plop(t, TICKET.plop)
  const gone = easeExit(along(t, TICKET.gone - 0.2, 0.22))
  parts.ticket = { transform: `translate(0px, ${n(10 * gone)}px) scale(${n(there * (1 - 0.5 * gone))})`, opacity: popped(there) * (1 - gone) }
}

function states(parts: Parts, t: number) {
  NODES.forEach((_, index) => {
    const reached = arrives(index)
    const up = plop(t, STAND.first + index * STAND.each)
    const hit = give(t, reached) + (index === 1 ? give(t, SKIP.back) * 0.6 : 0)
    parts[`state-${index}`] = { transform: `${move(NODES[index].x, NODES[index].y)} ${size(up * (1 + hit * 0.06), up * (1 - hit * 0.08))}`, opacity: popped(up) }
    const lit = easeOut(along(t, reached, 0.25))
    parts[`lit-${index}`] = { opacity: lit }
    parts[`name-${index}`] = { opacity: easeOut(along(t, NAMES.first + index * NAMES.each, 0.3)) * (0.42 + 0.58 * lit) }
  })
  parts['trail-in'] = { dash: dash(swing(along(t, LEAVES, IN_LASTS))) }
  STEPS.forEach((_, index) => (parts[`trail-${index}`] = { dash: dash(swing(along(t, STEP_LEAVES[index], STEP_LASTS))) }))
}

/** The gate across the short cut, which shakes when it is hit, and the word for what it did. */
function refusal(parts: Parts, t: number) {
  const up = plop(t, STAND.first + 0.5)
  parts.gate = { transform: `${move(GATE.x + give(t, SKIP.hits) * 3, GATE.y)} ${size(up)}`, opacity: popped(up) }
  const stamp = along(t, SKIP.hits, 0.08)
  const pressed = 1 + 0.6 * (1 - easeOut(along(t, SKIP.hits, 0.18))) - give(t, SKIP.hits + 0.1) * 0.08
  parts.stamp = { transform: `scale(${n(stamp > 0 ? pressed : 1)})`, opacity: stamp }
}

/** The lock on reviews, which opens when the order is COMPLETED. */
function reviews(parts: Parts, t: number) {
  const opens = arrives(4) + 0.3
  const up = plop(t, STAND.first + 0.6)
  const hit = give(t, opens)
  parts.lock = { transform: `${move(LOCK.x, LOCK.y)} ${size(up * (1 + hit * 0.06), up * (1 - hit * 0.08))}`, opacity: popped(up) }
  const open = easeOut(along(t, opens, 0.3))
  parts['lock-lit'] = { opacity: open }
  parts['shackle-lit'] = { opacity: open }
  parts.shackle = { transform: move(0, -6 * swing(along(t, opens, 0.35))) }
  parts['name-lock'] = { opacity: easeOut(along(t, NAMES.first + 0.5, 0.3)) * (0.42 + 0.58 * open) }
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    map: { opacity: easeOut(along(t, MAP, 0.4)) },
  }
  table(parts, t)
  ticket(parts, t)
  states(parts, t)
  refusal(parts, t)
  reviews(parts, t)
  ball(parts, t)
  return rounded(parts)
}

