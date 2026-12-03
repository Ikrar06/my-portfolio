import { flushSync } from 'react-dom'
import { bayer } from '@/lib/dither/core'

export type ThemeName = 'light' | 'dark'
export type Point = { x: number; y: number }

/** How many held steps the wipe takes; styles/globals.css has one keyframe for each. */
export const WIPE_STEPS = 12
/** One cell of the wipe in CSS pixels: coarse, so it reads as pixels and not as a blur. */
const CELL = 10
/** How wide the dithered edge of the growing circle is, as a share of the whole distance. */
const EDGE = 0.32

/** Set on <html> while a wipe runs, so its styles apply to no other view transition. */
const MARK = 'data-theme-wipe'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const maskProperty = (step: number) => `--wipe-${step}`

let lastWipe = 0

export type WipeGrid = {
  /** Size of the screen in cells. */
  columns: number
  rows: number
  /** The cell the wipe grows from: the theme switch. */
  origin: Point
}

/**
 * Which cells show the new theme at a step from 1 to WIPE_STEPS, one byte per
 * cell (1 shown), row by row. The new theme grows as a circle from the switch
 * and reaches the farthest corner at the last step. Its edge is a band of
 * ordered dither: inside the band a cell opens when the Bayer threshold at its
 * place is below how far the edge has passed it, so the circle frays into
 * pixels like the drawings are shaded, and a cell once open stays open.
 */
export function wipeCells(step: number, { columns, rows, origin }: WipeGrid): Uint8Array {
  const reach = Math.max(
    Math.hypot(origin.x, origin.y),
    Math.hypot(columns - 1 - origin.x, origin.y),
    Math.hypot(origin.x, rows - 1 - origin.y),
    Math.hypot(columns - 1 - origin.x, rows - 1 - origin.y),
    1,
  )
  // The edge leads the band: at the last step the band's trailing side has passed the farthest corner.
  const front = (step / WIPE_STEPS) * (1 + EDGE)
  const cells = new Uint8Array(columns * rows)
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const passed = (front - Math.hypot(x - origin.x, y - origin.y) / reach) / EDGE
      cells[y * columns + x] = step >= WIPE_STEPS || bayer(x, y) < passed ? 1 : 0
    }
  }
  return cells
}

/** The cells of one step as a picture, one pixel to a cell: opaque where the new theme shows. */
function maskImage(cells: Uint8Array, grid: WipeGrid): string | null {
  const canvas = document.createElement('canvas')
  canvas.width = grid.columns
  canvas.height = grid.rows
  const context = canvas.getContext('2d')
  if (!context) return null
  const image = context.createImageData(grid.columns, grid.rows)
  cells.forEach((cell, index) => {
    image.data[index * 4 + 3] = cell ? 255 : 0
  })
  context.putImageData(image, 0, 0)
  return `url("${canvas.toDataURL('image/png')}")`
}

/** One mask per step for a screen of the given size, growing from a point on it; null when nothing can draw them. */
export function wipeMasks(width: number, height: number, from: Point): string[] | null {
  const grid: WipeGrid = {
    columns: Math.max(1, Math.ceil(width / CELL)),
    rows: Math.max(1, Math.ceil(height / CELL)),
    origin: { x: Math.floor(from.x / CELL), y: Math.floor(from.y / CELL) },
  }
  const masks: string[] = []
  for (let step = 1; step <= WIPE_STEPS; step += 1) {
    const mask = maskImage(wipeCells(step, grid), grid)
    if (!mask) return null
    masks.push(mask)
  }
  return masks
}

function prepare(root: HTMLElement, id: string, masks: string[]) {
  masks.forEach((mask, index) => root.style.setProperty(maskProperty(index + 1), mask))
  root.setAttribute(MARK, id)
}

/** Removes what `prepare` set, unless a later wipe has taken over. */
function cleanUp(root: HTMLElement, id: string) {
  if (root.getAttribute(MARK) !== id) return
  root.removeAttribute(MARK)
  for (let step = 1; step <= WIPE_STEPS; step += 1) root.style.removeProperty(maskProperty(step))
}

/**
 * Changes the theme. Where the browser has view transitions and the person has
 * not asked for less motion, the new theme grows over the old one from the
 * switch (`from`, in window coordinates; the top right corner when not given)
 * in coarse dithered pixels; everywhere else it changes at once. The theme is
 * changed exactly once on every path, including when the browser refuses a
 * transition.
 */
export function changeTheme(next: ThemeName, setTheme: (theme: ThemeName) => void, from?: Point): void {
  const prefersLessMotion = typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION).matches
  if (typeof document.startViewTransition !== 'function' || prefersLessMotion) {
    setTheme(next)
    return
  }

  const width = window.innerWidth
  const height = window.innerHeight
  const masks = wipeMasks(width, height, from ?? { x: width, y: 0 })
  if (!masks) {
    setTheme(next)
    return
  }

  const root = document.documentElement
  lastWipe += 1
  const id = String(lastWipe)
  let applied = false
  prepare(root, id, masks)

  try {
    const transition = document.startViewTransition(() => {
      applied = true
      // The browser captures the new state when this returns, so the theme must be on the page by then.
      flushSync(() => setTheme(next))
    })
    const done = () => cleanUp(root, id)
    // A skipped transition rejects; the theme has changed either way.
    transition.finished.then(done, done)
    // `ready` rejects too when a transition is skipped; it needs no action, only an answer.
    transition.ready?.then(undefined, () => {})
  } catch {
    // The browser would not start a transition (a hidden tab, for one): change the theme plainly.
    cleanUp(root, id)
    if (!applied) setTheme(next)
  }
}
