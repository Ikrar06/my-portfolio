import { COMMAND } from '@/components/scene/studies/agent-hub/copy'
import { DROP, FILES, FORK, FORK_TRACK, HINGE, LANE, QUEUE_AT, RING, STATIONS, STOP_X } from '@/components/scene/studies/agent-hub/layout'
import { sceneTiming } from '@/lib/motion/tokens'
import { headingOn, pointOn, type Point } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The story of agent-hub's scene as a function of time. `agent run` is typed;
 * the run is born under it and drops onto your working tree, where its branch
 * leaves for a Git worktree of its own; it goes through the eight fixed
 * stages one by one, lighting each, and stops at a gate until a person presses
 * resume; past the last stage the pull request is drawn back up to the
 * repository, and only then does the lock let the second run, which waited in
 * the queue, come up to the branch. Your files are never touched. Nothing
 * here touches the page.
 */
export { STATIONS } from '@/components/scene/studies/agent-hub/layout'

const { rest, recede } = sceneTiming

/** Seconds from the start of a loop. */
const PROMPT = { plop: 0.15, types: 0.45, lasts: 0.9 }
const SETUP = { main: 0.1, files: 0.3, each: 0.08, named: 0.6, fork: 0.85, lane: 1.1, back: 1.45, stations: 1.35, gate: 1.75, worktree: 1.65 }
const BORN = 1.6
const DROPS = { leaves: 1.8, arrives: 2.1 }
const BRANCH = { leaves: 2.2, arrives: 2.8 }
const LOCKS = { shuts: 2.5, opens: 10.2 }
const QUEUED = { plop: 3.0, named: 3.2, leaves: 10.5, lasts: 0.6 }
export const GATE_TIMES = { stops: 4.05, resumed: 5.05, opens: 5.1 } as const
const RESUME = { plop: 4.35, gone: 5.5 }
const PR = { draws: 9.35, lasts: 0.7, ring: 9.95 }
const END = QUEUED.leaves + QUEUED.lasts + 0.1

export const LOOP = END + rest + recede
/** A moment in the rest: every stage lit, the pull request opened and the next run let through. */
export const STILL = END + rest / 2

type Leg = { from: number; to: number; leaves: number; arrives: number }
/** The run's way along the lane: to the second stage, up to the gate, and on from stage to stage. */
const LEGS: readonly Leg[] = [
  { from: STATIONS[0].x, to: STATIONS[1].x, leaves: 3.1, arrives: 3.5 },
  { from: STATIONS[1].x, to: STOP_X, leaves: 3.8, arrives: GATE_TIMES.stops },
  { from: STOP_X, to: STATIONS[2].x, leaves: 5.3, arrives: 5.6 },
  ...[2, 3, 4, 5, 6].map((k) => ({ from: STATIONS[k].x, to: STATIONS[k + 1].x, leaves: 5.9 + (k - 2) * 0.7, arrives: 6.3 + (k - 2) * 0.7 })),
]

/** When the run reaches each stage, and when it leaves it. */
export const arrives = (stage: number) => (stage === 0 ? BRANCH.arrives : LEGS[stage === 1 ? 0 : stage].arrives)
const leaving = (stage: number) => LEGS[stage < 2 ? stage : stage + 1].leaves

type Actor = Point & { heading: number; stretch: number; landed: number; moving: boolean }
const resting = (place: Point, landed: number): Actor => ({ ...place, heading: 0, stretch: 0, landed, moving: false })

/** Where the run is: born, dropped onto the working tree, down its branch, then along the lane. */
function actor(t: number): Actor {
  if (t < DROPS.leaves) return resting(DROP, -1)
  if (t < DROPS.arrives) {
    const q = along(t, DROPS.leaves, DROPS.arrives - DROPS.leaves)
    return { x: DROP.x, y: mix(DROP.y, FORK.y, q * q), heading: 90, stretch: 0.18 * q, landed: -1, moving: true }
  }
  if (t < BRANCH.leaves) return resting(FORK, DROPS.arrives)
  if (t < BRANCH.arrives) {
    const q = along(t, BRANCH.leaves, BRANCH.arrives - BRANCH.leaves)
    return { ...pointOn(FORK_TRACK, swing(q)), heading: headingOn(FORK_TRACK, swing(q)), stretch: 0.2 * Math.sin(Math.PI * q), landed: -1, moving: true }
  }
  let landed = BRANCH.arrives
  let x = STATIONS[0].x
  for (const leg of LEGS) {
    if (t < leg.leaves) break
    if (t < leg.arrives) {
      const q = along(t, leg.leaves, leg.arrives - leg.leaves)
      return { x: mix(leg.from, leg.to, swing(q)), y: LANE.y, heading: 0, stretch: 0.2 * Math.sin(Math.PI * q), landed: -1, moving: true }
    }
    landed = leg.arrives
    x = leg.to
  }
  return resting({ x, y: LANE.y }, landed)
}

/** Which way the run looks: where it goes, at the gate and then at the button, and at last up at what it opened. */
function look(t: number, run: Actor): Point {
  const rad = (run.heading * Math.PI) / 180
  if (run.moving) return { x: 2 * Math.cos(rad), y: 2 * Math.sin(rad) }
  if (t > GATE_TIMES.stops && t < GATE_TIMES.opens) return t > RESUME.plop + 0.1 ? { x: 0.6, y: 2 } : { x: 2, y: 0 }
  if (t > PR.draws) return { x: 1.5, y: -1.5 }
  return { x: Math.sin(t * 1.7) * 1.2, y: Math.cos(t * 1.1) * 0.6 }
}

function ball(parts: Parts, t: number) {
  const run = actor(t)
  const flat = run.landed < 0 ? 0 : give(t, run.landed) * (run.landed === GATE_TIMES.stops ? 0.3 : 0.2)
  const born = plop(t, BORN, 0.35)
  const settled = easeOut(along(t, arrives(7) + 0.3, 0.6)) * bob(t, sceneTiming.bob.near, 2.6)
  const h = n(run.heading)
  const { x, y } = look(t, run)
  parts.ball = { transform: `${move(run.x, run.y + settled)} ${size(born)}`, opacity: popped(born) }
  parts['ball-body'] = { transform: `rotate(${h}deg) ${size(1 + run.stretch - flat, 1 / (1 + run.stretch) + flat)} rotate(${-h}deg)` }
  parts['ball-eyes'] = { transform: move(x, y + flat * 4) }
}

/** The lane drawn behind the run, and the way back up drawn once it has reached the last stage. */
function trails(parts: Parts, t: number) {
  const first = STATIONS[0].x
  const run = actor(t)
  const onLane = t < BRANCH.arrives ? 0 : (run.x - first) / (STATIONS[7].x - first)
  parts['trail-fork'] = { dash: n3(1 - swing(along(t, BRANCH.leaves, BRANCH.arrives - BRANCH.leaves))) }
  parts['trail-lane'] = { dash: n3(1 - onLane) }
  parts['trail-back'] = { dash: n3(1 - easeInOut(along(t, PR.draws, PR.lasts))) }
}

const n3 = (value: number) => Math.round(value * 1000) / 1000
const drawing = (t: number, from: number, lasts: number) => ({ dash: n3(1 - easeInOut(along(t, from, lasts))) })
/** Type that comes up from a little below. */
const named = (t: number, from: number) => {
  const shown = easeOut(along(t, from, 0.3))
  return { transform: `translate(0px, ${n(6 * (1 - shown))}px)`, opacity: shown }
}

/** The map: the working tree with its files, and the worktree with its stations and gate. */
function map(parts: Parts, t: number) {
  parts['track-main'] = drawing(t, SETUP.main, 0.5)
  parts['track-fork'] = drawing(t, SETUP.fork, 0.4)
  parts['track-lane'] = drawing(t, SETUP.lane, 0.5)
  parts['track-back'] = drawing(t, SETUP.back, 0.4)
  parts['name-working'] = named(t, SETUP.named)
  parts['name-worktree'] = named(t, SETUP.worktree)
  FILES.forEach((_, index) => {
    const up = plop(t, SETUP.files + index * SETUP.each, 0.45)
    parts[`file-${index}`] = { transform: size(1, up), opacity: popped(up) }
  })
  STATIONS.forEach(({ x, y }, index) => {
    const there = plop(t, SETUP.stations + index * 0.05, 0.4)
    parts[`station-${index}`] = { transform: `${move(x, y)} ${size(there)}`, opacity: popped(there) }
    parts[`lit-${index}`] = { opacity: easeOut(along(t, arrives(index), 0.25)) }
  })
  const gate = plop(t, SETUP.gate, 0.4)
  // The arm lies level before the run, shivers as it stops there, and stands upright to let it through.
  const lift = easeInOut(along(t, GATE_TIMES.opens, 0.35))
  const shiver = give(t, GATE_TIMES.stops) * 4
  parts.gate = { transform: `${move(HINGE.x, HINGE.y)} ${size(gate)}`, opacity: popped(gate) }
  parts['gate-arm'] = { transform: `rotate(${n(shiver + 90 * lift)}deg)` }
}

/** Something that slides in at `from` and out at `to`. */
function shown(t: number, from: number, to: number, anchor = -50) {
  const arrived = easeOut(along(t, from, 0.2))
  const left = easeOut(along(t, to, 0.15))
  return { transform: `translate(${anchor}%, ${n(8 * (1 - arrived) - 8 * left)}px)`, opacity: arrived * (1 - left) }
}

/** From this stage on a name ends at its station instead of standing centred under it, so the longest stay inside the card. */
export const RIGHT_ALIGNED = 6

/** The name of the stage the run is at, one at a time; at the gate, that it waits there, and the button that lets it go on. */
function captions(parts: Parts, t: number) {
  const { stops, resumed, opens } = GATE_TIMES
  STATIONS.forEach((_, k) => {
    const from = k === 0 ? arrives(0) - 0.25 : k === 2 ? opens + 0.25 : leaving(k - 1) + 0.2
    const to = k === 1 ? stops : k === 7 ? Infinity : leaving(k) + 0.2
    parts[`caption-${k}`] = shown(t, from, to, k >= RIGHT_ALIGNED ? -100 : -50)
  })
  parts.waiting = shown(t, stops + 0.05, opens + 0.25)
  const button = plop(t, RESUME.plop, 0.4)
  const pressed = 1 - 0.14 * Math.sin(Math.PI * along(t, resumed, 0.2))
  const gone = easeExit(along(t, RESUME.gone, 0.25))
  parts.resume = { transform: `translate(-50%, 0px) scale(${n(button * pressed * (1 - 0.2 * gone))})`, opacity: popped(button) * (1 - gone) }
}

/** The lock at the mouth of the branch, and the second run that waits behind it until the first is done. */
function queue(parts: Parts, t: number) {
  const shut = plop(t, LOCKS.shuts, 0.4)
  const open = easeOut(along(t, LOCKS.opens, 0.2))
  const gone = easeExit(along(t, LOCKS.opens + 0.15, 0.3))
  parts.lock = { transform: `${move(0, -4 * gone)} ${size(shut * (1 - 0.3 * gone))}`, opacity: popped(shut) * (1 - gone) }
  parts['lock-shackle'] = { transform: move(0, -4 * open) }
  const born = plop(t, QUEUED.plop, 0.35)
  const q = along(t, QUEUED.leaves, QUEUED.lasts)
  const x = mix(QUEUE_AT.x, FORK.x, swing(q))
  const flat = give(t, QUEUED.leaves + QUEUED.lasts) * 0.2
  const stretch = 0.2 * Math.sin(Math.PI * q)
  parts.queued = { transform: `${move(x, QUEUE_AT.y + bob(t, sceneTiming.bob.near * 0.6, 3.1, 0.4) * (1 - stretch * 5))} ${size(born)}`, opacity: popped(born) }
  parts['queued-body'] = { transform: size(1 + stretch - flat, 1 / (1 + stretch) + flat) }
  parts['queued-eyes'] = { transform: move(2, 0) }
  const label = named(t, QUEUED.named)
  parts['name-queue'] = { ...label, opacity: label.opacity * (1 - easeOut(along(t, QUEUED.leaves, 0.25))) }
}

/** The command, typed letter by letter, with its caret. */
function prompt(parts: Parts, t: number) {
  const there = plop(t, PROMPT.plop, 0.4)
  const typing = t < PROMPT.types + PROMPT.lasts
  const count = Math.round(along(t, PROMPT.types, PROMPT.lasts) * COMMAND.length)
  parts.prompt = { transform: `scale(${n(there)})`, opacity: popped(there) }
  parts['prompt-text'] = { text: COMMAND.slice(0, count) }
  parts.caret = { opacity: t < BORN && (typing || (t * 2.5) % 1 < 0.5) ? 1 : 0 }
}

/** Everything the scene writes at `time` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const ring = plop(t, PR.ring, 0.45)
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    ring: { transform: `${move(RING.x, RING.y)} ${size(ring)}`, opacity: popped(ring) },
  }
  prompt(parts, t)
  map(parts, t)
  trails(parts, t)
  captions(parts, t)
  queue(parts, t)
  ball(parts, t)
  return rounded(parts)
}
