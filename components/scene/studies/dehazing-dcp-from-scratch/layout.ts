import { at, type Point } from '@/lib/scene/curve'

/**
 * Where everything of the dehazing scene stands, in the drawing's own units:
 * on the left the image, a small city under a sky; on the right the map that
 * is worked out from it, one tile for each patch of the image; between the
 * two, the three colour channels of the patch being read.
 */
export const VIEW = { w: 480, h: 432 } as const

/** Patches to a side, in the image as in the map. */
export const GRID = 4
export const CELLS = GRID * GRID
export const IMAGE = { x: 24, y: 106, size: 240, r: 16 } as const
export const PATCH = IMAGE.size / GRID
export const MAP = { x: 304, y: 152, tile: 34, gap: 4, r: 8 } as const
export const MAP_SIZE = GRID * MAP.tile + (GRID - 1) * MAP.gap

/** The patches are read from the bottom row up, left to right: the near city first, the far sky last. */
export const rowOf = (cell: number) => GRID - 1 - Math.floor(cell / GRID)
export const columnOf = (cell: number) => cell % GRID

export const patchAt = (cell: number): Point => at(IMAGE.x + (columnOf(cell) + 0.5) * PATCH, IMAGE.y + (rowOf(cell) + 0.5) * PATCH)
export const tileAt = (cell: number): Point => at(MAP.x + columnOf(cell) * (MAP.tile + MAP.gap) + MAP.tile / 2, MAP.y + rowOf(cell) * (MAP.tile + MAP.gap) + MAP.tile / 2)

/**
 * The dark channel of each patch, from 0 to 1, in the order they are read: the
 * least of the three channels anywhere in it. Low in the near city, where
 * something is always dark; high where the haze is thick, and highest in the
 * sky. Not measured: the shape of the thing, not its values.
 */
export const DARK = [0.36, 0.3, 0.4, 0.34, 0.5, 0.56, 0.44, 0.52, 0.7, 0.62, 0.74, 0.66, 0.84, 0.92, 0.86, 0.82] as const
/** The patch where the atmospheric light is read: the brightest of the dark channel. */
export const ATMOSPHERE = DARK.indexOf(Math.max(...DARK) as (typeof DARK)[number])
/** The transmission that follows from the dark channel, as in the study: t = 1 - omega dark / A. */
const OMEGA = 0.95
export const transmission = (cell: number) => 1 - (OMEGA * DARK[cell]) / DARK[ATMOSPHERE]

/** The three channels of the first patch, as heights from 0 to 1; the least of them is its dark channel. */
export const CHANNELS = [0.62, DARK[0], 0.5] as const
export const LEAST = CHANNELS.indexOf(Math.min(...CHANNELS) as (typeof CHANNELS)[number])
export const BARS = { x: (IMAGE.x + IMAGE.size + MAP.x) / 2, base: IMAGE.y + IMAGE.size - 8, height: 44, w: 6, gap: 3 } as const

/** The haze over the image, in bands from the top: thicker the further away, as the study's vertical depth model has it. */
const BANDS = 24
const band = IMAGE.size / BANDS
const thickness = (index: number) => 0.86 - (0.5 * index) / (BANDS - 1)
/**
 * Each veil covers the image from its top down to the bottom of its band, so
 * the veils lie over each other and the haze has no seams: how opaque each is
 * makes the haze over every band come out at its thickness.
 */
export const VEILS = Array.from({ length: BANDS }, (_, index) => {
  const below = index === BANDS - 1 ? 0 : thickness(index + 1)
  return { height: (index + 1) * band, opacity: 1 - (1 - thickness(index)) / (1 - below) }
})

/** The city: where each building stands, how wide and how tall, from the ground up. */
export const GROUND = IMAGE.y + IMAGE.size - 14
export const BUILDINGS = [
  { x: 42, w: 24, h: 72 },
  { x: 68, w: 22, h: 116 },
  { x: 92, w: 30, h: 88 },
  { x: 124, w: 24, h: 148 },
  { x: 150, w: 28, h: 104 },
  { x: 180, w: 22, h: 130 },
  { x: 204, w: 26, h: 84 },
  { x: 232, w: 14, h: 58 },
] as const

/** The smoothed map, in stripes from the top, each the transmission of where it lies. */
const STRIPE_COUNT = 12
export const STRIPES = Array.from({ length: STRIPE_COUNT }, (_, index) => {
  const share = (index + 0.5) / STRIPE_COUNT
  const row = Math.min(GRID - 1, Math.max(0, share * GRID - 0.5))
  const low = Math.floor(row)
  const high = Math.min(GRID - 1, low + 1)
  const mean = (r: number) => Array.from({ length: GRID }, (_, c) => transmission((GRID - 1 - r) * GRID + c)).reduce((a, b) => a + b) / GRID
  return { y: (index * MAP_SIZE) / STRIPE_COUNT, t: mean(low) + (mean(high) - mean(low)) * (row - low) }
})

/** How much ink a tile of the map takes, for a value from 0 to 1: the map is drawn light where the value is high. */
export const ink = (value: number) => Math.round((10 + 70 * (1 - value)) * 10) / 10
