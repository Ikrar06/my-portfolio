/**
 * Ordered dithering with a 4x4 Bayer matrix: turns a greyscale image into
 * pure ink and paper, with the density of ink carrying the tone.
 */

/** The 16 thresholds of the 4x4 Bayer matrix, row by row. */
export const BAYER_4: readonly number[] = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
]

const MATRIX_SIZE = 4
const LEVELS = 16
const LUMA_RANGE = 256

const isPositiveInteger = (value: number) => Number.isInteger(value) && value > 0

/**
 * Dithers a greyscale image.
 *
 * @param luma one byte per pixel, 0 for black to 255 for white, row by row
 * @returns one byte per pixel: 1 for ink, 0 for paper
 */
export function orderedDither(luma: Uint8Array, width: number, height: number): Uint8Array {
  if (!isPositiveInteger(width) || !isPositiveInteger(height)) {
    throw new RangeError(`Expected positive whole dimensions, received ${width} by ${height}`)
  }
  if (luma.length !== width * height) {
    throw new RangeError(`Expected ${width * height} bytes for ${width} by ${height}, received ${luma.length}`)
  }

  return Uint8Array.from(luma, (value, index) => {
    const x = index % width
    const y = Math.floor(index / width)
    const threshold = BAYER_4[(y % MATRIX_SIZE) * MATRIX_SIZE + (x % MATRIX_SIZE)]
    return value < ((threshold + 0.5) * LUMA_RANGE) / LEVELS ? 1 : 0
  })
}

export type BackgroundInput = {
  /** One byte per pixel, 0 for black to 255 for white. */
  luma: Uint8Array
  /** One byte per pixel, 0 for grey to 255 for the most saturated colour. */
  chroma: Uint8Array
  width: number
  height: number
  /** Pixels at least this light can be background. */
  minLuma?: number
  /** Pixels more colourful than this are never background. */
  maxChroma?: number
}

const DEFAULT_MIN_LUMA = 165
const DEFAULT_MAX_CHROMA = 40

/**
 * Finds a plain light background by flooding in from the image edges. Only
 * light, colourless pixels connected to an edge count, so light details
 * inside the subject (lettering, a reflection) are kept.
 *
 * @returns one byte per pixel: 1 for background, 0 for subject
 */
export function edgeBackground(input: BackgroundInput): Uint8Array {
  const { luma, chroma, width, height } = input
  const minLuma = input.minLuma ?? DEFAULT_MIN_LUMA
  const maxChroma = input.maxChroma ?? DEFAULT_MAX_CHROMA
  const size = width * height
  if (!isPositiveInteger(width) || !isPositiveInteger(height) || luma.length !== size || chroma.length !== size) {
    throw new RangeError(`Expected two planes of ${size} bytes for ${width} by ${height}`)
  }

  const background = new Uint8Array(size)
  const canBeBackground = (index: number) => luma[index] >= minLuma && chroma[index] <= maxChroma
  const queue: number[] = []
  const visit = (index: number) => {
    if (background[index] === 0 && canBeBackground(index)) {
      background[index] = 1
      queue.push(index)
    }
  }

  for (let x = 0; x < width; x += 1) {
    visit(x)
    visit((height - 1) * width + x)
  }
  for (let y = 0; y < height; y += 1) {
    visit(y * width)
    visit(y * width + width - 1)
  }
  for (let head = 0; head < queue.length; head += 1) {
    const index = queue[head]
    const x = index % width
    if (x > 0) visit(index - 1)
    if (x < width - 1) visit(index + 1)
    if (index >= width) visit(index - width)
    if (index < size - width) visit(index + width)
  }

  return background
}
