/**
 * Ordered dithering, the way every piece of tone on the site is made: a cell
 * is inked when its threshold in the 8x8 Bayer matrix is below the tone wanted
 * there. Sixty-four levels, spread so evenly that a gradient reads as a smooth
 * change of density rather than as bands. The drawings in SVG and the canvases
 * that move (components/dither/) use the same thresholds, so they belong
 * together.
 */

/** The 8x8 Bayer matrix, row by row: each threshold from 0 to 63 once. */
export const BAYER_8: readonly number[] = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
]

const wrap = (n: number) => ((n % 8) + 8) % 8

/** The threshold of the cell at column x and row y, between 0 and 1 (never either). */
export function bayer(x: number, y: number): number {
  return (BAYER_8[wrap(y) * 8 + wrap(x)] + 0.5) / 64
}

/** Whether the cell at column x and row y carries ink at a tone from 0 (none) to 1 (full). */
export function inkAt(x: number, y: number, tone: number): boolean {
  return bayer(x, y) < tone
}

export type RampTile = {
  /** Width of the tile in cells; it repeats across. Eight keeps the whole matrix. */
  columns: number
  /** Height of the tile in cells; the ramp runs from its first row to its last. */
  rows: number
  /** Tone at the first row and at the last. */
  from: number
  to: number
}

/**
 * The inked cells of a tile whose tone changes evenly from its first row to its
 * last: dense at one end and sparse at the other, the way light falls off. A
 * fill made of it repeats across and is drawn once down.
 */
export function rampCells({ columns, rows, from, to }: RampTile): Array<{ column: number; row: number }> {
  const cells: Array<{ column: number; row: number }> = []
  for (let row = 0; row < rows; row += 1) {
    const tone = rows === 1 ? from : from + ((to - from) * row) / (rows - 1)
    for (let column = 0; column < columns; column += 1) if (inkAt(column, row, tone)) cells.push({ column, row })
  }
  return cells
}
