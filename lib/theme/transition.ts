import { flushSync } from 'react-dom'
import { inkedCells } from '@/lib/design/bayer'

export type ThemeName = 'light' | 'dark'

/** How many held steps the wipe takes; styles/globals.css has one keyframe for each. */
export const WIPE_STEPS = 8

/** Set on <html> while a wipe runs, so its styles apply to no other view transition. */
const MARK = 'data-theme-wipe'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const maskProperty = (step: number) => `--wipe-${step}`

let lastWipe = 0

/**
 * One mask image per step, as CSS values. Each is a 4x4 tile in which the
 * cells of the Bayer matrix below a rising threshold are opaque, so the new
 * theme appears in the same ordered pattern the drawings are shaded with.
 */
export function wipeMasks(): string[] {
  return Array.from({ length: WIPE_STEPS }, (_, index) => {
    const cells = inkedCells(((index + 1) * 16) / WIPE_STEPS)
      .map(({ column, row }) => `<rect x="${column}" y="${row}" width="1" height="1"/>`)
      .join('')
    const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4" shape-rendering="crispEdges">${cells}</svg>`
    return `url("data:image/svg+xml,${encodeURIComponent(tile)}")`
  })
}

function prepare(root: HTMLElement, id: string) {
  wipeMasks().forEach((mask, index) => root.style.setProperty(maskProperty(index + 1), mask))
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
 * not asked for less motion, the new theme is wiped in over the old one in
 * coarse pixels; everywhere else it changes at once. The theme is changed
 * exactly once on every path, including when the browser refuses a transition.
 */
export function changeTheme(next: ThemeName, setTheme: (theme: ThemeName) => void): void {
  const prefersLessMotion = typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION).matches
  if (typeof document.startViewTransition !== 'function' || prefersLessMotion) {
    setTheme(next)
    return
  }

  const root = document.documentElement
  lastWipe += 1
  const id = String(lastWipe)
  let applied = false
  prepare(root, id)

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
