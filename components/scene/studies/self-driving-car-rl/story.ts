import { dur, sceneTiming } from '@/lib/motion/tokens'
import { at, type Point } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, clamp, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'
import { AGENTS, bendAt, cast, CORNERS, HALF, LENGTH, offRoad, placeAt, RANGE, RAYS, sOfCorner, START } from '@/components/scene/studies/self-driving-car-rl/layout'

/**
 * The story of the self-driving scene as a function of time. On a split
 * screen the same track is drawn twice, corner by corner on a grid and then
 * rounded off; a car stands on each, DQN's and PPO's, and casts its seven
 * sensors at the walls. On the first try each car drives straight on where
 * the road bends, its forward sensor shrinking to nothing, and hits the wall;
 * it starts again and this time drives the lap, the gauges below reading its
 * sensors and one of the nine actions lit for what it does. Each agent lights
 * when its lap is done. Nothing here touches the page.
 */
const { rest, recede } = sceneTiming

/** Units a second: on a straight, and in the sharpest bend. */
const FAST = 190
const SLOW = 100
/** How much bend, in radians per unit, slows a car all the way down. */
const BRAKE = 34
/** How far past the finish line a car rolls to a stop. */
const ROLL = { by: 24, lasts: 0.7 }
/** A car on its lap wanders a little either side of the middle of the road. */
const SWAY = { by: 2.5, period: 1.3 }
/** The edge of the road a car's middle can reach before its corner touches the wall. */
const WALL = HALF - 5

/** Seconds from the start of a round. */
const CARS = 1.9
const EP1 = 2.6
const STEP = 0.01

const speedAt = (s: number) => mix(FAST, SLOW, clamp(Math.max(...[0, 20, 40].map((ahead) => Math.abs(bendAt(s + ahead)))) * BRAKE))

/** How far round the lap a car is, every STEP seconds from the start, until it is round. */
const LAP = (() => {
  const table = [0]
  while (table[table.length - 1] < LENGTH) table.push(table[table.length - 1] + speedAt(table[table.length - 1]) * STEP)
  return table
})()
const LAP_TIME = (LAP.length - 2) * STEP + ((LENGTH - LAP[LAP.length - 2]) / (LAP[LAP.length - 1] - LAP[LAP.length - 2])) * STEP

function lapS(u: number): number {
  const k = clamp(u / LAP_TIME) * (LAP_TIME / STEP)
  const low = Math.min(Math.floor(k), LAP.length - 2)
  return Math.min(LENGTH, mix(LAP[low], LAP[low + 1], k - low))
}
const lapTimeAt = (s: number) => LAP.findIndex((value) => value >= s) * STEP

/** Where the first try leaves the road: DQN at the second bend, PPO at the fourth. */
const BRANCHES = [sOfCorner(1) - 32, sOfCorner(3) - 32]

/** The first try of one agent: the lap until it should turn, then straight on until it meets the wall. */
const TRIES = BRANCHES.map((branch) => {
  const from = placeAt(branch)
  const leaves = lapTimeAt(branch)
  const ahead = (u: number) => at(from.x + Math.cos(from.heading) * FAST * (u - leaves), from.y + Math.sin(from.heading) * FAST * (u - leaves))
  let hits = leaves
  while (offRoad(ahead(hits)) < WALL) hits += STEP / 2
  return { from, leaves, hits, ahead }
})

/** When each agent's car starts, crashes, comes back, starts again and finishes its lap. */
export const RUNS = TRIES.map(({ hits }) => {
  const crash = EP1 + hits
  const respawn = crash + 1
  const ep2 = respawn + 0.45
  return { ep1: EP1, crash, respawn, ep2, lapEnd: ep2 + LAP_TIME }
})

const END = Math.max(...RUNS.map(({ lapEnd }) => lapEnd)) + ROLL.lasts + 0.1
export const LOOP = END + rest + recede
/** A moment in the rest: both laps done, both agents lit, the sensors read where the cars stopped. */
export const STILL = END + rest / 2

type Car = Point & { heading: number; size: number; seen: number; squash: number; reach: number; action: number }

/** Which of the nine actions: speed by row, fast at the top, and steering by column, left to right. */
function rawActionAt(s: number): number {
  const bend = [12, 20, 28].reduce((sum, ahead) => sum + bendAt(s + ahead), 0) / 3
  const steer = bend < -0.008 ? 0 : bend > 0.008 ? 2 : 1
  const speed = speedAt(s)
  const row = speed >= 165 ? 0 : speed >= 125 ? 1 : 2
  return row * 3 + steer
}

/** The action for every unit of the lap, where one held for less than SETTLE units gives way to the one before it, so the lights do not flicker. */
const SETTLE = 28
const ACTIONS = (() => {
  const raw = Array.from({ length: Math.ceil(LENGTH) + 1 }, (_, s) => rawActionAt(s))
  const runs = raw.reduce<{ action: number; from: number; to: number }[]>((list, action, s) => {
    const last = list[list.length - 1]
    return last && last.action === action ? [...list.slice(0, -1), { ...last, to: s }] : [...list, { action, from: s, to: s }]
  }, [])
  const held = runs.reduce<{ action: number; from: number; to: number }[]>((list, run) => {
    const last = list[list.length - 1]
    if (last && (run.to - run.from < SETTLE || last.action === run.action)) return [...list.slice(0, -1), { ...last, to: run.to }]
    return [...list, run]
  }, [])
  return raw.map((_, s) => held.find(({ from, to }) => s >= from && s <= to)!.action)
})()
const actionAt = (s: number) => ACTIONS[Math.min(ACTIONS.length - 1, Math.max(0, Math.floor(s)))]

/** On the lap, `u` seconds after it starts: a little to one side of the middle, a different side for each agent. */
function onLap(agent: number, u: number): Pick<Car, 'x' | 'y' | 'heading' | 'action'> {
  const rolled = ROLL.by * easeOut(along(u, LAP_TIME, ROLL.lasts))
  const s = lapS(u) + rolled
  const place = placeAt(s)
  const aside = SWAY.by * Math.sin((2 * Math.PI * u) / SWAY.period + agent * 2) * clamp(u * 2) * (1 - clamp(rolled / ROLL.by))
  const x = place.x - Math.sin(place.heading) * aside
  const y = place.y + Math.cos(place.heading) * aside
  return { x, y, heading: place.heading, action: u >= LAP_TIME ? 7 : actionAt(s) }
}

const waiting = { ...START, action: -1 }

/** Where the car of `agent` is at `t`, which way it faces in radians, and what it does. */
export function carAt(agent: number, t: number): Car {
  const run = RUNS[agent]
  const tri = TRIES[agent]
  if (t < run.ep1) return { ...waiting, size: plop(t, CARS), seen: 1, squash: 0, reach: swing(along(t, CARS + 0.3, 0.45)) }
  if (t < run.crash) {
    const u = t - run.ep1
    const pose = u < tri.leaves ? onLap(agent, u) : { ...tri.ahead(u), heading: tri.from.heading, action: 1 }
    return { ...pose, size: 1, seen: 1, squash: 0, reach: 1 }
  }
  if (t < run.respawn) {
    const gone = easeExit(along(t, run.crash + 0.5, 0.3))
    // The sensors draw back into the car as it fades, so the gauges fall to nothing rather than jump.
    const reach = 1 - easeInOut(along(t, run.crash + 0.45, 0.4))
    return { ...tri.ahead(tri.hits), heading: tri.from.heading, action: -1, size: 1, seen: 1 - gone, squash: give(t, run.crash), reach }
  }
  const pose = t < run.ep2 ? waiting : onLap(agent, t - run.ep2)
  return { ...pose, size: plop(t, run.respawn), seen: 1, squash: 0, reach: swing(along(t, run.respawn + 0.15, 0.35)) }
}

/** The instants, in seconds back, an action's light is the share of. */
const LIT = Array.from({ length: 4 }, (_, index) => (index * dur.fast) / 3)
const share = (value: number) => Math.round(clamp(value) * 1000) / 1000
const degrees = (radians: number) => (radians * 180) / Math.PI

/** The car, its sensors and what they read, and the action it takes. */
function carParts(parts: Parts, agent: number, t: number) {
  const car = carAt(agent, t)
  const shown = popped(car.size) * car.seen
  parts[`car-${agent}`] = { transform: `${move(car.x, car.y)} ${turn(degrees(car.heading))} ${size(car.size)}`, opacity: shown }
  parts[`car-body-${agent}`] = { transform: size(1 - 0.15 * car.squash, 1 + 0.1 * car.squash) }
  parts[`rays-${agent}`] = { transform: `${move(car.x, car.y)} ${turn(degrees(car.heading))}`, opacity: shown }
  RAYS.forEach((angle, ray) => {
    const reads = cast(car, car.heading + (angle * Math.PI) / 180) * car.reach
    const dash = share(1 - reads / RANGE)
    parts[`ray-${agent}-${ray}`] = { dash }
    parts[`hit-${agent}-${ray}`] = { transform: move(reads, 0), opacity: clamp((car.reach - 0.8) * 5) }
    parts[`bar-${agent}-${ray}`] = { dash }
  })
  // An action lights and goes out over a short moment: the share of the last few instants it was the one taken.
  const taken = LIT.map((ago) => (ago ? carAt(agent, t - ago).action : car.action))
  for (let cell = 0; cell < 9; cell += 1) {
    // It grows out of the middle of its cell, whole in colour, so a light half on never reads as a muddy one.
    const on = taken.filter((action) => action === cell).length / LIT.length
    parts[`act-${agent}-${cell}`] = { transform: `scale(${n(mix(0.4, 1, on))})`, opacity: on > 0 ? 1 : 0 }
  }
}

/** The track as the builder draws it: corners on the grid, the straight lines between them, then the road. */
function trackParts(parts: Parts, agent: number, t: number) {
  const built = easeOut(along(t, 1.7, 0.4))
  parts[`grid-${agent}`] = { opacity: easeOut(along(t, 0.05, 0.3)) * (1 - easeOut(along(t, 1.9, 0.5))) }
  CORNERS.forEach(({ x, y }, corner) => {
    const there = plop(t, 0.2 + corner * 0.09, 0.4)
    parts[`dot-${agent}-${corner}`] = { transform: `${move(x, y)} ${size(there)}`, opacity: popped(there) * (1 - built) }
  })
  parts[`polygon-${agent}`] = { dash: share(1 - easeInOut(along(t, 0.75, 0.6))), opacity: 1 - built }
  parts[`road-${agent}`] = { opacity: easeOut(along(t, 1.3, 0.5)) }
  parts[`finish-lit-${agent}`] = { opacity: easeOut(along(t, RUNS[agent].lapEnd, 0.3)) }
}

/** What is set in type and the gauges under the track. */
function typeParts(parts: Parts, agent: number, t: number) {
  const named = easeOut(along(t, 0.25 + agent * 0.08, 0.35))
  parts[`label-${agent}`] = { transform: `translate(-50%, ${n(6 * (1 - named))}px)`, opacity: named }
  // The lit name plops over the ink one rather than fading through it, which would muddy both colours.
  const lit = plop(t, RUNS[agent].lapEnd, dur.slow)
  parts[`label-lit-${agent}`] = { transform: size(lit), opacity: popped(lit) }
  parts[`readout-${agent}`] = { opacity: easeOut(along(t, 2, 0.4)) }
  for (const caption of [0, 1]) {
    const shown = easeOut(along(t, 2.2 + caption * 0.1, 0.3))
    parts[`caption-${agent}-${caption}`] = { transform: `translate(-50%, ${n(4 * (1 - shown))}px)`, opacity: shown }
  }
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
  }
  AGENTS.forEach((_, agent) => {
    trackParts(parts, agent, t)
    typeParts(parts, agent, t)
    carParts(parts, agent, t)
  })
  return rounded(parts)
}
