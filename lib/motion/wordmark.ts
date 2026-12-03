/**
 * The footer wordmark under the pointer (components/site/wordmark.tsx).
 * Distances and lifts are in ems of the wordmark's own size, so the effect
 * keeps its proportions from a phone to a wide screen.
 */

/** How high the letter right under the pointer rises: enough to show the foot the field cuts off. */
export const MAX_LIFT = 0.14

/** How far from the pointer a letter still feels it: a little under two letters' width. */
export const LIFT_REACH = 0.9

/**
 * How far a letter rises for a pointer this far from its centre. A raised
 * cosine: full height over the letter, falling away smoothly, and arriving at
 * zero with no slope, so no letter jumps as the pointer passes out of reach.
 */
export function liftFor(distance: number): number {
  const t = Math.abs(distance) / LIFT_REACH
  if (t >= 1) return 0
  return (MAX_LIFT * (1 + Math.cos(Math.PI * t))) / 2
}
