import type { CSSProperties } from 'react'

/**
 * The lines of a flow diagram. They are drawing only (aria-hidden): the order
 * of the steps is carried by the list they sit in. Each is laid out and drawn
 * by styles/flow.css; what is set here is when it is drawn (its slot), when the
 * marker runs along it, and for a join how far sideways it reaches.
 */

const vars = (values: Record<string, number | null>) =>
  Object.fromEntries(Object.entries(values).filter((entry) => entry[1] !== null)) as CSSProperties

/** An open arrow head pointing right; the stylesheet turns it for a line that runs down. */
function Head() {
  return (
    <svg className="flow-head" viewBox="0 0 12 12" focusable="false">
      <path d="M3.5 2 L8.5 6 L3.5 10" />
    </svg>
  )
}

/** The line from a step to the next one in the same line of the flow. */
export function NextWire({ slot, run }: { slot: number; run: number }) {
  return (
    <span aria-hidden="true" className="flow-wire flow-next" style={vars({ '--slot': slot, '--run': run })}>
      <span className="flow-line" />
      <Head />
      <span className="flow-dot" />
    </span>
  )
}

type JoinWireProps = { slot: number; run: number | null; reach: number; branch: boolean }

/**
 * The line into the first step of a line of the flow from the step above it:
 * down, across to this step if it stands elsewhere, and down again.
 */
export function JoinWire({ slot, run, reach, branch }: JoinWireProps) {
  const way = reach > 0 ? 'left' : reach < 0 ? 'right' : 'down'
  return (
    <span
      aria-hidden="true"
      className="flow-wire flow-join"
      data-way={way}
      data-branch={branch ? '' : undefined}
      style={vars({ '--slot': slot, '--run': run, '--reach': reach })}
    >
      <span className="flow-leg flow-leg-out" />
      <span className="flow-leg flow-leg-across" />
      <span className="flow-leg flow-leg-in" />
      <Head />
      {run === null ? null : <span className="flow-dot" />}
    </span>
  )
}

/** A branch in the narrow layout: out of the left of its step, down the margin and into the step it leads to. */
export function RailWire({ from, to, slot }: { from: number; to: number; slot: number }) {
  return (
    <li aria-hidden="true" className="flow-rail" style={vars({ '--rail-from': from, '--rail-end': to + 1, '--slot': slot })}>
      <span className="flow-leg flow-leg-out" />
      <span className="flow-leg flow-leg-across" />
      <span className="flow-leg flow-leg-in" />
      <Head />
    </li>
  )
}
