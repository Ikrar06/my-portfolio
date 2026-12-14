/** Whether the header is drawn in to Sel alone, and the position the next turn is measured from. */
export type Compact = { y: number; compact: boolean }

/** Pixels. This near the top the header is always open. */
export const AT_TOP = 48
/** Pixels the page must travel one way before the header answers, so a tremble of the hand does nothing. */
export const TURN = 8

/** The header after the page has scrolled to `y`: drawn in on the way down, open on the way up. */
export function followScroll(state: Compact, y: number): Compact {
  if (y <= AT_TOP) return { y, compact: false }
  const travelled = y - state.y
  const onward = state.compact ? travelled > 0 : travelled < 0
  // Further the same way: measure the next turn from here.
  if (onward) return { ...state, y }
  return Math.abs(travelled) < TURN ? state : { y, compact: !state.compact }
}
