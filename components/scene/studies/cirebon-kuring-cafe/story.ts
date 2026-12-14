import { sceneTiming } from '@/lib/motion/tokens'
import { headingOn, pointOn, type Curve } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'
import { BAR, BARS, CHECKS, DB, ENDS, PHONE, pipOf, reverse, SCREENS, STATIONS, STEPS, STOCK, TRACKS, WATCHERS } from './layout'

/**
 * The story of the cafe's scene as a function of time. A guest scans the QR
 * code on the table and the order rolls out of the phone into the one
 * database. From there it is taken to the cashier, the kitchen and the waiter
 * in turn, and each time it comes back the database pushes the new state out
 * to every screen at once: the guest's phone, the owner's dashboard and the
 * staff tablets light the same step together. Once it is served, the
 * ingredients come off the stock without anyone going there, and the order is
 * checked off. Nothing here touches the page.
 */
const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const SET = { db: 0.15, screens: 0.4, each: 0.07, map: 0.75, names: 1.0, nameEach: 0.06 }
const SCAN = { from: 1.35, lasts: 0.5 }
const BORN = 1.85
const FIRST_ROLL = 0.6
const LEAVES_PHONE = 2.15
const ARRIVES_DB = LEAVES_PHONE + FIRST_ROLL
const ROLL = 0.55
/** A change going out of the database to every screen: drawn, held, gone. */
const PUSH = { draw: 0.35, hold: 0.1, wipe: 0.3 }
const PUSHED = PUSH.draw + PUSH.hold + PUSH.wipe
/** The trail behind the order goes into where it arrived in this long. */
const TAIL = 0.2
/** Back in the database, before the change goes out. */
const SETTLE = 0.2
/** At a station, while that role does its part. */
const WORK = 0.5
const PER_STATION = PUSHED + ROLL + WORK + ROLL + SETTLE

/** When the database pushes out step `step` (0 placed, 1 verified, 2 cooked, 3 served). */
export const pushed = (step: number) => ARRIVES_DB + SETTLE + step * PER_STATION
/** When that step reaches the screens. */
const reached = (step: number) => pushed(step) + PUSH.draw
/** When the order goes down to a station, is there, goes back up and is back in the database. */
export function visit(station: number) {
  const down = pushed(station) + PUSHED
  const docked = down + ROLL
  const up = docked + WORK
  return { down, docked, up, back: up + ROLL }
}

const SERVED = reached(STEPS - 1)
const DONE = SERVED + 0.2
const END = DONE + sceneTiming.plop
/** The finished order is looked at a little before the rest. */
const LOOK = 1
export const LOOP = END + LOOK + rest + recede
/** A moment in the rest: every step lit everywhere, the stock taken, the order checked off. */
export const STILL = END + (LOOK + rest) / 2

type Run = { start: number; draw: number; hold: number; wipe: number; shape: (share: number) => number }

/** How much of a line is drawn: 1 not yet, 0 whole, -1 gone into its far end. */
function dashOf(t: number, runs: readonly Run[]): number {
  const run = runs.find(({ start, draw, hold, wipe }) => t >= start && t < start + draw + hold + wipe)
  if (!run) return 1
  const drawn = run.shape(along(t, run.start, run.draw))
  const wiped = easeInOut(along(t, run.start + run.draw + run.hold, run.wipe))
  return Math.round((1 - drawn - wiped) * 1000) / 1000
}

const pushRun = (step: number): Run => ({ start: pushed(step), ...PUSH, shape: easeOut })
const rollRun = (start: number, lasts: number): Run => ({ start, draw: lasts, hold: 0, wipe: TAIL, shape: swing })
/** Which screens a step is pushed to: those that watch the order, and the stock once it is served. */
const reaches = (step: number, screen: number) => (WATCHERS as readonly number[]).includes(screen) || (screen === STOCK && step === STEPS - 1)

const OUT_RUNS = SCREENS.map((_, screen) => {
  const station = (STATIONS as readonly number[]).indexOf(screen)
  const pushes = Array.from({ length: STEPS }, (__, step) => step).filter((step) => reaches(step, screen)).map(pushRun)
  return station < 0 ? pushes : [...pushes, rollRun(visit(station).down, ROLL)]
})
/** The ways back into the database: from the phone, and from each station. */
export const INS = [PHONE, ...STATIONS] as const
const IN_RUNS = INS.map((screen) => (screen === PHONE ? [rollRun(LEAVES_PHONE, FIRST_ROLL)] : [rollRun(visit(STATIONS.indexOf(screen as (typeof STATIONS)[number])).up, ROLL)]))

type Trip = { track: Curve; leaves: number; lasts: number }
const TRIPS: readonly Trip[] = [
  { track: reverse(TRACKS[PHONE]), leaves: LEAVES_PHONE, lasts: FIRST_ROLL },
  ...STATIONS.flatMap((screen, station) => [
    { track: TRACKS[screen], leaves: visit(station).down, lasts: ROLL },
    { track: reverse(TRACKS[screen]), leaves: visit(station).up, lasts: ROLL },
  ]),
]

/** Where the order is, which way it is going and how much it stretches with its speed. */
function orderAt(t: number) {
  const trip = TRIPS.reduce<Trip | null>((last, each) => (t >= each.leaves ? each : last), null)
  if (!trip) return { place: ENDS[PHONE], heading: 90, stretch: 0 }
  const share = along(t, trip.leaves, trip.lasts)
  return { place: pointOn(trip.track, swing(share)), heading: headingOn(trip.track, swing(share)), stretch: 0.2 * Math.sin(Math.PI * share) }
}

/** When a screen lights up: the phone when it is scanned, the stock when it is taken from, the rest at the first change. */
const litAt = (screen: number) => (screen === PHONE ? SCAN.from : screen === STOCK ? SERVED : reached(0))

function screens(t: number): Parts {
  const parts: Parts = {}
  SCREENS.forEach(({ x, y }, screen) => {
    const stands = plop(t, SET.screens + screen * SET.each)
    const station = (STATIONS as readonly number[]).indexOf(screen)
    const pinged = Array.from({ length: STEPS }, (_, step) => (reaches(step, screen) ? give(t, reached(step)) * 0.4 : 0)).reduce((a, b) => a + b, 0)
    const hit = pinged + (station < 0 ? 0 : give(t, visit(station).docked))
    parts[`screen-${screen}`] = { transform: `${move(x, y)} ${size(stands * (1 + 0.05 * hit), stands * (1 - 0.07 * hit))}`, opacity: popped(stands) }
    parts[`lit-${screen}`] = { opacity: easeOut(along(t, litAt(screen), 0.3)) }
    const named = easeOut(along(t, SET.names + screen * SET.nameEach, 0.3))
    parts[`name-${screen}`] = { transform: `translate(-50%, ${n((screen < 2 ? -6 : 6) * (1 - named))}px)`, opacity: named }
    parts[`out-${screen}`] = { dash: dashOf(t, OUT_RUNS[screen]) }
  })
  WATCHERS.forEach((screen) => {
    for (let step = 0; step < STEPS; step += 1) {
      const lit = plop(t, reached(step), 0.35)
      const { x, y } = pipOf(SCREENS[screen].kind, step)
      parts[`pip-${screen}-${step}`] = { transform: `${move(x, y)} ${size(lit)}`, opacity: popped(lit) }
    }
  })
  INS.forEach((screen, index) => (parts[`in-${screen}`] = { dash: dashOf(t, IN_RUNS[index]) }))
  return parts
}

function order(t: number): Parts {
  const { place, heading, stretch } = orderAt(t)
  const born = plop(t, BORN, 0.35)
  const scan = along(t, SCAN.from, SCAN.lasts)
  return {
    scan: { transform: move(0, mix(-11, 11, easeInOut(scan))), opacity: Math.min(1, Math.sin(Math.PI * scan) * 3) },
    ball: { transform: `${move(place.x, place.y)} ${size(born)}`, opacity: popped(born) },
    'ball-body': { transform: `${turn(heading - 90)} ${size(1 / (1 + stretch), 1 + stretch)}` },
  }
}

/**
 * What each role does while the order is docked with it: the cashier checks
 * the payment off, the kitchen's pot starts to steam, the waiter lifts the
 * cover off the plate and puts it back.
 */
function roles(t: number): Parts {
  const [cashier, kitchen, waiter] = STATIONS.map((_, station) => visit(station).docked + 0.08)
  const steam = easeOut(along(t, kitchen, 0.4))
  const lift = Math.sin(Math.PI * easeInOut(along(t, waiter, WORK - 0.08)))
  return {
    'role-0': { dash: Math.round((1 - easeOut(along(t, cashier, 0.3))) * 1000) / 1000 },
    'role-1': { transform: move(0, 4 * (1 - steam)), opacity: steam },
    'role-2': { transform: `${move(0, -5 * lift)} ${turn(-12 * lift)}` },
  }
}

function result(t: number): Parts {
  const parts: Parts = {}
  const taken = easeInOut(along(t, SERVED, 0.6))
  BARS.forEach(({ x, after }, bar) => (parts[`bar-${bar}`] = { transform: `${move(x, BAR.bottom)} ${size(1, mix(1, after, taken))}` }))
  CHECKS.forEach(({ x, y }, index) => {
    const shown = plop(t, DONE + index * 0.08)
    parts[`check-${index}`] = { transform: `${move(x, y)} ${size(shown)}`, opacity: popped(shown) }
  })
  return parts
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const arrivals = [ARRIVES_DB, ...STATIONS.map((_, station) => visit(station).back)]
  const hit = arrivals.reduce((sum, at) => sum + give(t, at), 0)
  const db = plop(t, SET.db)
  return rounded({
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    map: { opacity: easeOut(along(t, SET.map, 0.4)) },
    db: { transform: `${move(DB.x, DB.y)} ${size(db * (1 + 0.06 * hit), db * (1 - 0.08 * hit))}`, opacity: popped(db) },
    'name-db': { opacity: easeOut(along(t, SET.names + 0.4, 0.3)) },
    ...screens(t),
    ...order(t),
    ...roles(t),
    ...result(t),
  })
}
