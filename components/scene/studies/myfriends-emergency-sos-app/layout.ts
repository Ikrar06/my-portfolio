import { at, type Point } from '@/lib/scene/curve'

/**
 * Where everything of the MyFriends scene stands, in the drawing's own units.
 * At the top the slide-to-send widget; under it the three layers of the
 * notification system, each a lane that leaves the end of the slide and runs
 * back across the card; at the bottom the three phone states the study tested,
 * each with a drop from every layer that reaches it. Which layer reaches which
 * state is the study's own table: foreground by layers 1 and 3, background by
 * layer 3, terminated by layers 2 and 3.
 */
export const VIEW = { w: 480, h: 460 } as const

/** The slide-to-send widget, drawn round its own middle. */
export const PILL = { x: 248, y: 58, w: 408, h: 48 } as const
/** How far the thumb goes each way of the pill's middle, and its size. */
export const THUMB = { reach: 180, r: 18 } as const
/** The share of the slide past which the alert is sent. */
export const THRESHOLD = 0.8
/** Where the threshold is across the pill, in the pill's own units. */
export const TICK_X = -THUMB.reach + THRESHOLD * THUMB.reach * 2

/** The phone states, left to right, and the lanes of the layers, top to bottom. */
export const COLUMNS = [72, 200, 328] as const
export const ROWS = [156, 210, 264] as const
/** For each layer, the states it reaches, in the order its lane passes them. */
export const REACHES: readonly (readonly number[])[] = [[0], [2], [2, 1, 0]]

/** The lanes leave the slide's end, go down and turn back across the card. */
const SPINE = { x: PILL.x + THUMB.reach, top: PILL.y + PILL.h / 2 }
const CORNER = 24
/** A lane ends at the last state it reaches. */
const laneEnd = (layer: number) => COLUMNS[REACHES[layer][REACHES[layer].length - 1]]

export const lanePath = (layer: number) => {
  const y = ROWS[layer]
  return `M${SPINE.x} ${SPINE.top}V${y - CORNER}Q${SPINE.x} ${y} ${SPINE.x - CORNER} ${y}H${laneEnd(layer)}`
}

/** The same lane as points close enough together to be walked along. */
function lanePoints(layer: number): Point[] {
  const y = ROWS[layer]
  const corner = Array.from({ length: 13 }, (_, step) => {
    const p = step / 12
    const q = 1 - p
    // The quadratic corner of lanePath, from (x, y - c) round (x, y) to (x - c, y).
    return at(q * q * SPINE.x + 2 * q * p * SPINE.x + p * p * (SPINE.x - CORNER), q * q * (y - CORNER) + 2 * q * p * y + p * p * y)
  })
  return [at(SPINE.x, SPINE.top), ...corner, at(laneEnd(layer), y)]
}

export type Lane = { points: readonly Point[]; lengths: readonly number[]; total: number }

function walk(points: readonly Point[]): Lane {
  const lengths = points.reduce<number[]>((sum, point, index) => [...sum, index ? sum[index - 1] + Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y) : 0], [])
  return { points, lengths, total: lengths[lengths.length - 1] }
}

export const LANES: readonly Lane[] = ROWS.map((_, layer) => walk(lanePoints(layer)))

/** The place `distance` units along a lane. */
export function placeOn({ points, lengths, total }: Lane, distance: number): Point {
  const d = Math.min(Math.max(distance, 0), total)
  const next = Math.max(1, lengths.findIndex((length) => length >= d))
  const share = (d - lengths[next - 1]) / (lengths[next] - lengths[next - 1] || 1)
  const [a, b] = [points[next - 1], points[next]]
  return at(a.x + (b.x - a.x) * share, a.y + (b.y - a.y) * share)
}

/** How far along its lane a layer meets a state. */
export const distanceTo = (layer: number, column: number) => LANES[layer].total - (COLUMNS[column] - laneEnd(layer))

/** The phones, standing on the bottom of the card. */
export const PHONE = { y: 356, w: 50, h: 84, r: 11 } as const
/** Each state's drop starts at the highest layer that reaches it and ends on the top of its phone. */
export const DROPS = COLUMNS.map((x, column) => {
  const top = ROWS[REACHES.findIndex((reached) => reached.includes(column))]
  return { x, top, bottom: PHONE.y - PHONE.h / 2 - 6 }
})
/** Every place a layer reaches a state, as [layer, column]. */
export const CELLS = REACHES.flatMap((columns, layer) => columns.map((column) => [layer, column] as const))
