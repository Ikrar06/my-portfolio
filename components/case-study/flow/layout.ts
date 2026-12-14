import type { Flow } from './parse-flow'

/**
 * Where each step of a flow stands and when it is drawn.
 *
 * Wide, the lines of a flow share one grid of columns, as many as every line
 * can divide evenly, so each line fills the width and an arrow from one line to
 * the next can be measured in columns. A line of one step is centred across the
 * width; a branch stands under the step it leaves. Narrow, every step has a row
 * of its own (styles/flow.css), and a branch is drawn as a rail at the left.
 *
 * The drawing is counted in slots: each node, then the line out of it, in
 * reading order. The marker that follows runs along the main way only, so its
 * runs are counted apart.
 */

export type StepJoin = {
  /** How far right of this step the step it comes from stands, in this step's widths. */
  readonly reach: number
  readonly branch: boolean
}

export type StepLayout = {
  readonly row: number
  readonly column: number
  readonly span: number
  /** The only step of its line, centred across the width. */
  readonly lone: boolean
  readonly slot: number
  readonly join: StepJoin | null
  readonly joinSlot: number | null
  readonly joinRun: number | null
  /** The line to the next step of the same line. */
  readonly next: { readonly slot: number; readonly run: number } | null
}

/** A branch in the narrow layout: from the row of one step to the row of another, by their place in the list (from 1). */
export type Rail = { readonly from: number; readonly to: number; readonly slot: number }

export type FlowLayout = {
  readonly columns: number
  readonly steps: readonly StepLayout[]
  readonly rails: readonly Rail[]
  readonly slots: number
  readonly runs: number
}

/** More shared columns than this and the steps are set one to a column instead. */
const MOST_COLUMNS = 12

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
const lcm = (a: number, b: number): number => (a * b) / gcd(a, b)

type Place = { readonly row: number; readonly column: number; readonly span: number; readonly lone: boolean }

/** The rows that start with a branch, by the step they branch from. */
function branchSources(flow: Flow): Map<number, number> {
  return new Map(flow.joins.filter((join) => join.branch).map((join) => [join.to, join.from]))
}

function columnsOf(flow: Flow, branched: Map<number, number>): { columns: number; even: boolean } {
  const widths = flow.rows.filter((row) => !branched.has(row[0])).map((row) => row.length)
  const shared = widths.reduce(lcm, 1)
  if (shared <= MOST_COLUMNS) return { columns: shared, even: true }
  return { columns: Math.max(...flow.rows.map((row) => row.length)), even: false }
}

function placeSteps(flow: Flow): { columns: number; places: Place[] } {
  const branched = branchSources(flow)
  const { columns, even } = columnsOf(flow, branched)
  const places: Place[] = []
  flow.rows.forEach((row, rowIndex) => {
    const source = branched.get(row[0])
    const anchor = source === undefined ? null : places[source]
    const span = anchor ? anchor.span : even ? columns / row.length : 1
    const start = anchor ? anchor.column : 1
    row.forEach((step, offset) => {
      const column = Math.min(start + offset * span, columns - span + 1)
      places[step] = { row: rowIndex + 1, column, span, lone: row.length === 1 && !anchor && span === columns }
    })
  })
  return { columns, places }
}

const centre = (place: Place) => place.column - 1 + place.span / 2

/** The join into each step, measured from where the step it comes from stands. */
function joinsOf(flow: Flow, places: readonly Place[]): (StepJoin | null)[] {
  return flow.steps.map((_, index) => {
    const join = flow.joins.find((candidate) => candidate.to === index)
    if (!join) return null
    return { reach: (centre(places[join.from]) - centre(places[index])) / places[index].span, branch: join.branch }
  })
}

/** Lays a parsed flow out and counts when each of its parts is drawn. */
export function layoutFlow(flow: Flow): FlowLayout {
  const { columns, places } = placeSteps(flow)
  const joins = joinsOf(flow, places)
  const lastOfRow = new Set(flow.rows.map((row) => row[row.length - 1]))
  let slot = 0
  let run = 0
  const steps = flow.steps.map((_, index): StepLayout => {
    const join = joins[index]
    const joinSlot = join ? slot++ : null
    const joinRun = join && !join.branch ? run++ : null
    const nodeSlot = slot++
    const next = lastOfRow.has(index) ? null : { slot: slot++, run: run++ }
    return { ...places[index], slot: nodeSlot, join, joinSlot, joinRun, next }
  })
  const rails = flow.joins
    .filter((join) => join.branch)
    .map((join) => ({ from: join.from + 1, to: join.to + 1, slot: steps[join.to].joinSlot ?? 0 }))
  return { columns, steps, rails, slots: slot, runs: run }
}
