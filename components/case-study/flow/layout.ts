import type { Flow, FlowJoin, FlowStep } from './parse-flow'

/**
 * Where each stop of a flow stands on its track.
 *
 * A flow is drawn as one track with a stop for every step. In the text an
 * arrow down means the same as an arrow to the right, so the lines the writer
 * broke it into are only lines of text: every step goes on the one track, in
 * columns that are the same from the first line of the drawing to the last.
 * At the end of a line the track runs out of the panel and comes in again at
 * the start of the next, as reading does. A branch is not on the track; it is
 * a siding that hangs on the stop it leaves.
 *
 * There are two layouts in columns, one for a wide panel and one for a middling
 * one, and the stylesheet picks between them (styles/flow.css). On a narrow
 * panel the track runs straight down and none of this is used.
 */

export type StopPlace = {
  /** The line of the drawing the stop stands on, from 0. */
  readonly line: number
  /** The track runs out of the panel after this stop. */
  readonly leaves: boolean
  /** The track comes into the panel before this stop. */
  readonly enters: boolean
  /** A siding hangs on this line, so the line keeps room for it above the track. */
  readonly roomy: boolean
}

export type TrackStop = {
  readonly step: FlowStep
  readonly wide: StopPlace
  readonly mid: StopPlace
  /** The steps of the branch that leaves the track here; none for most stops. */
  readonly siding: readonly FlowStep[]
}

export type Track = {
  readonly stops: readonly TrackStop[]
  /** The columns of the wide layout and of the middling one. */
  readonly wide: number
  readonly mid: number
}

/** Up to this many stops share one line of a wide panel. */
const ONE_LINE = 5

/** The columns of a wide panel: one line while it fits, and after that the count that leaves the fewest places empty. */
export function wideColumns(count: number): number {
  if (count <= ONE_LINE) return count
  if (count === 6) return 3
  const empty = (columns: number) => (columns - (count % columns)) % columns
  return empty(4) <= empty(5) ? 4 : 5
}

/** The columns of a middling panel: threes, or fours where threes would leave one stop alone on the last line; four stops go in pairs. */
export function midColumns(count: number): number {
  if (count <= 3) return count
  if (count === 4) return 2
  return count % 3 === 1 ? 4 : 3
}

const placeOf = (index: number, count: number, columns: number, fork: number | undefined): StopPlace => ({
  line: Math.floor(index / columns),
  roomy: fork !== undefined && Math.floor(fork / columns) === Math.floor(index / columns),
  leaves: index % columns === columns - 1 && index < count - 1,
  enters: index > 0 && index % columns === 0,
})

/** Lays a parsed flow out on its track, or returns null for one it cannot draw truly: a branch that forks again. */
export function layoutTrack(flow: Flow): Track | null {
  const forks = flow.joins.filter((join) => join.branch)
  if (forks.length > 1) return null
  const fork: FlowJoin | undefined = forks[0]
  const main = fork ? flow.steps.slice(0, fork.to) : flow.steps
  const siding = fork ? flow.steps.slice(fork.to) : []
  const wide = wideColumns(main.length)
  const mid = midColumns(main.length)
  const stops = main.map((step, index) => ({
    step,
    wide: placeOf(index, main.length, wide, fork?.from),
    mid: placeOf(index, main.length, mid, fork?.from),
    siding: index === fork?.from ? siding : [],
  }))
  return { stops, wide, mid }
}
