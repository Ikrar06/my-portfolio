import { sceneTiming } from '@/lib/motion/tokens'
import { at, headingOn, pointOn, type Curve, type Point } from '@/lib/scene/curve'
import { along, bob, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The story of the assistant's scene as a function of time, and the machine
 * it happens in. A question turns into a small ball that rolls down a track
 * through six stations, each of which does its own thing with it; the camera
 * stays close to the ball and then draws back to show the whole machine with
 * the names of its layers. Every other question is stopped at the second
 * station. Nothing here touches the page.
 */
export { headingOn, pathOf, pointOn } from '@/lib/scene/curve'

/** The frame, and the machine drawn in it as it is seen from afar. */
export const VIEW = { w: 400, h: 480 } as const
export const NODE = {
  keyword: at(56, 64),
  guard: at(136, 126),
  intent: at(56, 188),
  api: at(136, 250),
  rag: at(56, 312),
  output: at(136, 374),
  tray: at(96, 436),
} as const
/** The stations in the order of the layers. */
export const STATIONS = [NODE.keyword, NODE.guard, NODE.intent, NODE.api, NODE.rag, NODE.output] as const
export const API = 3
export const START = at(96, -10)
/** Where the way to the private API leaves the track. */
export const FORK = at(56, 218)
export const SPUR = 'M56 216C56 238 136 222 136 250C136 280 56 268 56 292'

/** The track, a stretch from each stop to the next. */
export const TRACK: readonly Curve[] = [
  [START, at(96, 25), at(56, 30), NODE.keyword],
  [NODE.keyword, at(56, 100), at(136, 90), NODE.guard],
  [NODE.guard, at(136, 162), at(56, 152), NODE.intent],
  [NODE.intent, at(56, 229), at(56, 271), NODE.rag],
  [NODE.rag, at(56, 348), at(136, 338), NODE.output],
  [NODE.output, at(136, 410), at(96, 400), NODE.tray],
]

/** The bar across the track before the second station, and how far along that stretch a ball lies against it. */
export const GATE = { at: pointOn(TRACK[1], 0.6), turn: headingOn(TRACK[1], 0.6) + 90, stop: 0.485 } as const

/** The camera close to the ball: how much larger, where on the frame the ball is kept, and the highest it looks. */
const ZOOM = 2.3
const EYE = at(VIEW.w / 2, 220)
const SPINE = 96
const TOP = 4
/** Where on the frame the question stands, which is where the ball is born. */
export const ASK_AT = at(EYE.x, EYE.y - (TOP - START.y) * ZOOM)

const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const ASKED = 1.6
/** The words go first, then the bubble closes, and out of what is left of it comes the ball. */
const WORDS_GO = 0.07
const CLOSES = { from: ASKED + 0.04, lasts: 0.14 } as const
const BORN = ASKED + 0.16
const GROWS = 0.3
/** When the ball leaves for each stop and when it gets there. */
const RUNS = [
  [1.9, 2.4],
  [2.95, 3.5],
  [4.0, 4.55],
  [5.0, 5.65],
  [7.25, 7.8],
  [8.3, 8.8],
] as const
const LAND = RUNS[5][1]
const PULL = LAND + 0.2
const PULL_LASTS = 0.9
const REPLY = PULL + 0.75
const LINES = { first: REPLY + 0.3, each: 0.25, count: 3 }
const ANSWERED = LINES.first + LINES.each * LINES.count

/** The stopped question falls against the gate and bounces on it, lower every time. */
const FALL = RUNS[1][0]
const HIT = FALL + 0.34
const BOUNCES = [
  { height: 0.42, lasts: 0.42 },
  { height: 0.2, lasts: 0.3 },
  { height: 0.07, lasts: 0.2 },
] as const
const SETTLED = HIT + BOUNCES.reduce((sum, { lasts }) => sum + lasts, 0)
const STAMP = HIT + 0.7
const PULL_STOPPED = SETTLED + 0.65
const STOPPED = PULL_STOPPED + PULL_LASTS + 0.3

export const ANSWERED_ROUND = ANSWERED + rest + recede
export const STOPPED_ROUND = STOPPED + rest + recede
export const CYCLE = ANSWERED_ROUND + STOPPED_ROUND
/** A moment in the rest of the first round: the whole machine, lit, and the answer written. */
export const STILL = ANSWERED + rest / 2

type Rolling = { x: number; y: number; across: number; along: number; turn: number; look: Point }
export type Ball = Rolling & { size: number; lid: number; wide: number }
type Shown = { seen: number; y: number }

export type Pose = {
  round: 'answered' | 'stopped'
  /** How well the whole scene is seen: it comes up at the start of a round and goes at its end. */
  stage: number
  cam: { z: number; x: number; y: number }
  ball: Ball
  /** How much of each stretch of track the ball has been down. */
  trail: readonly number[]
  /** The six stations and the tray. */
  lit: readonly number[]
  teeth: readonly number[]
  checks: { keyword: number; guard: number; output: number }
  gate: { open: number; shake: number }
  guardShake: number
  tag: { size: number; seen: number }
  lever: number
  docs: { fan: number; swap: number; pick: number; eat: number }
  scan: { x: number; seen: number }
  tray: number
  ask: { size: number; words: number; typed: number; caret: boolean }
  captions: readonly Shown[]
  strike: number
  rows: readonly { seen: number; lit: number }[]
  reply: { size: number; lines: readonly number[] }
  /** `far` is 1 while the camera is close and 0 once it has drawn back. */
  stamp: { seen: number; size: number; far: number }
  idle: { ball: number; hud: number; sway: number }
}
type Story = Omit<Pose, 'round' | 'stage' | 'idle'>

/** At rest in a stop: pressed flat when it has just landed, looking about. */
function resting(point: Point, t: number, landed: number, amount: number): Rolling {
  const flat = give(t, landed) * amount
  return { ...point, across: 1 / (1 - flat), along: 1 - flat, turn: 0, look: at(Math.sin(t * 1.7) * 1.2, Math.cos(t * 1.1) * 0.6) }
}

/** On its way down a stretch: longer the faster it goes, looking where it is going. */
function moving(curve: Curve, p: number, stretch: number): Rolling {
  const heading = headingOn(curve, p)
  const rad = (heading * Math.PI) / 180
  return { ...pointOn(curve, p), across: 1 / (1 + stretch), along: 1 + stretch, turn: heading - 90, look: at(Math.cos(rad) * 2, Math.sin(rad) * 2) }
}

/** The ball of a question that gets through. */
function rolling(t: number): Rolling {
  let landed = BORN
  for (const [index, [leave, arrive]] of RUNS.entries()) {
    if (t < leave) return resting(TRACK[index][0], t, landed, index === 0 ? 0 : 0.22)
    if (t < arrive) {
      const q = along(t, leave, arrive - leave)
      return moving(TRACK[index], swing(q), 0.22 * Math.sin(Math.PI * q))
    }
    landed = arrive
  }
  return resting(NODE.tray, t, landed, 0.4)
}

/** The ball of a question that is stopped. */
function bouncing(t: number): Rolling {
  if (t < FALL) return rolling(t)
  const curve = TRACK[1]
  if (t < HIT) {
    const q = along(t, FALL, HIT - FALL)
    return moving(curve, GATE.stop * q ** 1.6, 0.2 * q)
  }
  let start = HIT
  for (const { height, lasts } of BOUNCES) {
    if (t < start + lasts) {
      const q = along(t, start, lasts)
      const back = 4 * q * (1 - q)
      // Flat where it touches the bar, at both ends of every bounce.
      const flat = 0.26 * (height / BOUNCES[0].height) * Math.max(0, 1 - back * 2.5)
      const there = moving(curve, GATE.stop * (1 - height * back), 0)
      return { ...there, across: 1 / (1 - flat), along: 1 - flat }
    }
    start += lasts
  }
  return { ...moving(curve, GATE.stop, 0), look: at(-0.6, 1.6) }
}

const blink = (t: number) => (t % 2.9 > 2.78 ? 0.15 : 1)

/** Close to the ball, a little behind it, until `pull`; then back to the whole frame. */
function camera(height: (t: number) => number, t: number, pull: number): Pose['cam'] {
  let sum = 0
  for (let n = 0; n < 6; n += 1) sum += height(t - n * 0.07)
  const focus = Math.max(TOP, sum / 6)
  const p = easeInOut(along(t, pull, PULL_LASTS))
  return { z: ZOOM ** (1 - p), x: mix(EYE.x - SPINE * ZOOM, 0, p), y: mix(EYE.y - focus * ZOOM, 0, p) }
}

/** Something that slides in at `from` and out at `to`. */
function shown(t: number, from: number, to: number): Shown {
  const arrived = easeOut(along(t, from, 0.2))
  const left = easeOut(along(t, to, 0.15))
  return { seen: arrived * (1 - left), y: 8 * (1 - arrived) - 8 * left }
}

function asked(t: number): Pose['ask'] {
  const closed = easeExit(along(t, CLOSES.from, CLOSES.lasts))
  return { size: plop(t, 0.15) * (1 - closed), words: 1 - along(t, ASKED, WORDS_GO), typed: along(t, 0.45, 0.9), caret: t < ASKED }
}

const rows = (t: number, pull: number, lit: readonly number[]) => lit.map((value, row) => ({ seen: easeOut(along(t, pull + 0.55 + row * 0.06, 0.35)), lit: value }))

function answered(t: number): Story {
  const roll = rolling(t)
  const swallow = 1 + 0.2 * Math.sin(Math.PI * along(t, 7.08, 0.3))
  const reading = t > 5.7 && t < 6.9
  const scan = along(t, 7.85, 0.4)
  return {
    cam: camera((u) => rolling(u).y, t, PULL),
    ball: { ...roll, look: reading ? at(2, 0.3) : roll.look, size: plop(t, BORN, GROWS) * swallow, lid: blink(t), wide: 1 },
    trail: RUNS.map(([leave, arrive]) => swing(along(t, leave, arrive - leave))),
    lit: [RUNS[0][1], 3.75, 4.6, 0, 5.7, 8.15, LAND].map((when) => (when ? easeOut(along(t, when, 0.3)) : 0)),
    teeth: Array.from({ length: 6 }, (_, tooth) => 1 - 0.65 * Math.sin(Math.PI * along(t, 2.38 + tooth * 0.05, 0.28))),
    checks: { keyword: plop(t, 2.8, 0.4), guard: plop(t, 3.75, 0.4), output: plop(t, 8.15, 0.4) },
    // It swings out of the way as the ball comes down to it.
    gate: { open: easeOut(along(t, 2.88, 0.3)), shake: 0 },
    guardShake: 0,
    // It is read and put away before the next layer is named over it.
    tag: { size: plop(t, 4.62), seen: 1 - easeOut(along(t, 5.2, 0.3)) },
    lever: easeInOut(along(t, 4.78, 0.2)),
    docs: { fan: plop(t, 5.72), swap: easeInOut(along(t, 6.1, 0.4)), pick: easeOut(along(t, 6.6, 0.25)), eat: easeInOut(along(t, 6.9, 0.25)) },
    scan: { x: mix(-1, 1, easeInOut(scan)), seen: Math.sin(Math.PI * scan) },
    tray: give(t, LAND),
    ask: asked(t),
    captions: [shown(t, 2.25, 3.3), shown(t, 3.3, 4.3), shown(t, 4.3, 5.08), shown(t, 5.08, 5.5), shown(t, 5.5, 7.55), shown(t, 7.55, PULL)],
    strike: easeOut(along(t, 5.16, 0.2)),
    rows: rows(t, PULL, [1, 1, 1, 0, 1, 1]),
    reply: {
      size: plop(t, REPLY),
      lines: Array.from({ length: LINES.count }, (_, line) => easeInOut(along(t, LINES.first + line * LINES.each, LINES.each))),
    },
    stamp: { seen: 0, size: 1, far: 0 },
  }
}

function stopped(t: number): Story {
  const startled = t > FALL && t < HIT + 0.3
  return {
    // Up to the gate it is the same story.
    ...answered(Math.min(t, FALL)),
    cam: camera((u) => bouncing(u).y, t, PULL_STOPPED),
    ball: { ...bouncing(t), size: plop(t, BORN, GROWS), lid: t > SETTLED ? 0.3 : blink(t), wide: startled ? 1.3 : 1 },
    trail: [1, t < FALL ? 0 : (bouncing(t).y - NODE.keyword.y) / (NODE.guard.y - NODE.keyword.y), 0, 0, 0, 0].map((value, index) =>
      index === 0 ? swing(along(t, RUNS[0][0], RUNS[0][1] - RUNS[0][0])) : value,
    ),
    gate: { open: 0, shake: give(t, HIT) * 3 },
    guardShake: give(t, HIT) * 2.5,
    ask: asked(t),
    captions: [shown(t, 2.25, 3.2), shown(t, 3.2, PULL_STOPPED), ...Array.from({ length: 4 }, () => ({ seen: 0, y: 0 }))],
    rows: rows(t, PULL_STOPPED, [1, 1, 0, 0, 0, 0]),
    // It comes down from above and gives a little.
    stamp: {
      seen: along(t, STAMP, 0.08),
      size: 1 + 0.8 * (1 - easeOut(along(t, STAMP, 0.18))) - give(t, STAMP + 0.1) * 0.1,
      far: 1 - easeInOut(along(t, PULL_STOPPED, PULL_LASTS)),
    },
  }
}

/** Everything in the scene at `t` seconds. */
export function poseAt(t: number): Pose {
  const inCycle = t % CYCLE
  const round = inCycle < ANSWERED_ROUND ? 'answered' : 'stopped'
  const since = round === 'answered' ? inCycle : inCycle - ANSWERED_ROUND
  const length = round === 'answered' ? ANSWERED_ROUND : STOPPED_ROUND
  return {
    ...(round === 'answered' ? answered(since) : stopped(since)),
    round,
    stage: easeOut(along(since, 0, 0.25)) * (1 - easeExit(along(since, length - recede, recede - 0.05))),
    idle: { ball: bob(t, sceneTiming.bob.near, 2.6), hud: bob(t, sceneTiming.bob.near, 3.4, 0.2), sway: bob(t, sceneTiming.bob.far, 3.1, 0.6) },
  }
}
