import { at, type Point } from '@/lib/scene/curve'

/**
 * The ground of the self-driving scene: a split screen of two panels, one per
 * agent, each with the same track and, under it, what its car senses and what
 * it does. The track is drawn the way the project's track builder draws one:
 * corners snapped to a grid, then rounded off with Chaikin's algorithm. The
 * seven sensors are cast against its walls for real, so what they read is
 * always where the car is. Nothing here touches the page.
 */
export const VIEW = { w: 480, h: 432 } as const
/** How far each panel is moved across the frame: DQN on the left, PPO on the right, mirrored about the split. */
export const PANELS = [0, 236] as const
/** The split between the panels, and how far down the frame it runs. */
export const SPLIT = { x: 240, top: 40, bottom: 392 } as const
export const AGENTS = ['DQN', 'PPO'] as const

/** The track builder's grid, and the corner of the box the track is drawn in. */
export const GRID = 18
export const ORIGIN = at(41, 94)
/** Half the width of the road: a sensor stops where it is this far from the middle line. */
export const HALF = 15
/** The longest a sensor reads; its distance is given as a share of this. */
export const RANGE = 80
export const CAR = { w: 24, h: 15 } as const
/** Seven rays from minus 90 to plus 90 degrees, as the study has them. */
export const RAYS = [-90, -60, -30, 0, 30, 60, 90] as const

/** The corners as they were placed on the grid, clockwise, in grid steps. */
const STEPS = [
  [9, 0],
  [9, 5],
  [5, 5],
  [5, 9],
  [0, 9],
  [0, 0],
] as const
export const CORNERS: readonly Point[] = STEPS.map(([x, y]) => at(ORIGIN.x + x * GRID, ORIGIN.y + y * GRID))
/** Where the line starts and ends: the middle of the top straight, on the grid too. */
const FINISH = at(ORIGIN.x + 2 * GRID, ORIGIN.y)

/** Chaikin's algorithm on a closed line: every edge cut at a quarter and three quarters, `rounds` times. */
export function chaikin(points: readonly Point[], rounds: number): Point[] {
  if (rounds <= 0) return [...points]
  const cut = points.flatMap((p, index) => {
    const q = points[(index + 1) % points.length]
    return [at(p.x * 0.75 + q.x * 0.25, p.y * 0.75 + q.y * 0.25), at(p.x * 0.25 + q.x * 0.75, p.y * 0.25 + q.y * 0.75)]
  })
  return chaikin(cut, rounds - 1)
}

/** The middle line of the road, closed, and how far along it each of its points is. */
export const LINE = chaikin([FINISH, ...CORNERS], 4)
const SEGMENTS = LINE.map((p, index) => {
  const q = LINE[(index + 1) % LINE.length]
  return { p, q, length: Math.hypot(q.x - p.x, q.y - p.y), heading: Math.atan2(q.y - p.y, q.x - p.x) }
})
const STARTS = SEGMENTS.reduce<number[]>((sums, _, index) => [...sums, index ? sums[index - 1] + SEGMENTS[index - 1].length : 0], [])
export const LENGTH = STARTS[STARTS.length - 1] + SEGMENTS[SEGMENTS.length - 1].length

const wrap = (s: number) => ((s % LENGTH) + LENGTH) % LENGTH
/** The smallest turn from one heading to another, in radians. */
export const turnBetween = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

function segmentAt(s: number) {
  const along = wrap(s)
  let low = 0
  let high = STARTS.length - 1
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (STARTS[mid] <= along) low = mid
    else high = mid - 1
  }
  return { index: low, share: (along - STARTS[low]) / SEGMENTS[low].length }
}

/** A place on the middle line and which way it runs there, in radians, turning smoothly from one edge to the next. */
export function placeAt(s: number): Point & { heading: number } {
  const { index, share } = segmentAt(s)
  const { p, q, heading } = SEGMENTS[index]
  const before = SEGMENTS[(index + SEGMENTS.length - 1) % SEGMENTS.length].heading
  const after = SEGMENTS[(index + 1) % SEGMENTS.length].heading
  const from = heading + turnBetween(heading, before) / 2
  const to = heading + turnBetween(heading, after) / 2
  return { x: p.x + (q.x - p.x) * share, y: p.y + (q.y - p.y) * share, heading: from + turnBetween(from, to) * share }
}

/** How sharply the road bends at `s`: radians per unit, more than 0 when it bends right. */
export const bendAt = (s: number) => turnBetween(placeAt(s - 8).heading, placeAt(s + 8).heading) / 16

/** How far a point is from the middle line of the road. */
export function offRoad({ x, y }: Point): number {
  let nearest = Infinity
  for (const { p, q, length } of SEGMENTS) {
    const share = Math.min(1, Math.max(0, ((x - p.x) * (q.x - p.x) + (y - p.y) * (q.y - p.y)) / (length * length)))
    nearest = Math.min(nearest, Math.hypot(x - (p.x + (q.x - p.x) * share), y - (p.y + (q.y - p.y) * share)))
  }
  return nearest
}

/** How far a ray from `from`, heading `angle` radians, goes before it meets a wall, up to RANGE. */
export function cast(from: Point, angle: number): number {
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  let distance = 0
  for (let step = 0; step < 64 && distance < RANGE; step += 1) {
    const free = HALF - offRoad(at(from.x + dx * distance, from.y + dy * distance))
    if (free < 0.3) return distance
    distance += free
  }
  return Math.min(distance, RANGE)
}

/** The s of the middle line nearest a corner, for the moments a car meets it. */
export function sOfCorner(corner: number): number {
  const { x, y } = CORNERS[corner]
  const index = LINE.reduce((best, p, at) => (Math.hypot(p.x - x, p.y - y) < Math.hypot(LINE[best].x - x, LINE[best].y - y) ? at : best), 0)
  return STARTS[index]
}

const pointsOf = (points: readonly Point[]) => points.map(({ x, y }, index) => `${index ? 'L' : 'M'}${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join('') + 'Z'
export const ROAD_D = pointsOf(LINE)
export const CORNERS_D = pointsOf(CORNERS)
/** The finish line across the road, where every lap starts and ends. */
export const START = placeAt(0)

/** Under the track: seven gauges for the sensors, then the nine actions, three ways to steer by three speeds. */
export const READOUT = { base: 358, tall: 50, bars: 43, gap: 14, grid: 155, top: 308, cell: 14, space: 4 } as const
export const BAR_X = RAYS.map((_, index) => READOUT.bars + index * READOUT.gap)
/** The actions in rows of speed, fast at the top, and in columns of steering: left, straight, right. */
export const CELLS = Array.from({ length: 9 }, (_, index) => ({
  x: READOUT.grid + (index % 3) * (READOUT.cell + READOUT.space),
  y: READOUT.top + Math.floor(index / 3) * (READOUT.cell + READOUT.space),
}))
export const CAPTION_Y = 372
/** The names of the agents, over the middle of their tracks. */
export const LABEL = { x: ORIGIN.x + 4.5 * GRID, top: 40 } as const
