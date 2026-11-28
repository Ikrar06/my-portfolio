/**
 * The 4x4 Bayer matrix: sixteen thresholds, 0 to 15, row by row. Filling the
 * cells whose threshold is below n gives an even dot pattern at n sixteenths
 * of full ink, which is how the drawings on this site carry tone.
 */
export const BAYER_4: readonly number[] = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
]

/** Row and column of each cell that carries ink at a density of n sixteenths. */
export function inkedCells(density: number): Array<{ column: number; row: number }> {
  if (!Number.isInteger(density) || density < 0 || density > 16) {
    throw new RangeError(`Expected a density from 0 to 16, received ${density}`)
  }
  return BAYER_4.flatMap((threshold, cell) =>
    threshold < density ? [{ column: cell % 4, row: Math.floor(cell / 4) }] : [],
  )
}
