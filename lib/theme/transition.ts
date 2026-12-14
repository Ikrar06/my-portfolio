import { flushSync } from 'react-dom'
import { isCalm } from '@/lib/motion/calm'

export type ThemeName = 'light' | 'dark'
export type Point = { x: number; y: number }

/** Set on <html> while a change runs, so its styles apply to no other view transition. */
const MARK = 'data-theme-wipe'
/** Where the circle opens from and how far it has to open (styles/globals.css, `theme-open`). */
const PLACE = { x: '--wipe-x', y: '--wipe-y', reach: '--wipe-reach' } as const

let lastWipe = 0

/** How far the farthest corner of a window lies from a point in it: the radius that covers all of it. */
export function reachOf(width: number, height: number, from: Point): number {
  return Math.ceil(Math.hypot(Math.max(from.x, width - from.x), Math.max(from.y, height - from.y)))
}

function prepare(root: HTMLElement, id: string, from: Point, reach: number) {
  root.style.setProperty(PLACE.x, `${from.x}px`)
  root.style.setProperty(PLACE.y, `${from.y}px`)
  root.style.setProperty(PLACE.reach, `${reach}px`)
  root.setAttribute(MARK, id)
}

/** Removes what `prepare` set, unless a later change has taken over. */
function cleanUp(root: HTMLElement, id: string) {
  if (root.getAttribute(MARK) !== id) return
  root.removeAttribute(MARK)
  for (const property of Object.values(PLACE)) root.style.removeProperty(property)
}

/**
 * Changes the theme. Where the browser has view transitions and the person has
 * not asked for less motion, the new theme opens over the old one as a circle
 * from the switch (`from`, in window coordinates; the top right corner when not
 * given); everywhere else it changes at once. The theme is changed exactly once
 * on every path, including when the browser refuses a transition.
 */
export function changeTheme(next: ThemeName, setTheme: (theme: ThemeName) => void, from?: Point): void {
  if (typeof document.startViewTransition !== 'function' || isCalm()) {
    setTheme(next)
    return
  }

  const width = window.innerWidth
  const height = window.innerHeight
  const origin = from ?? { x: width, y: 0 }
  const root = document.documentElement
  lastWipe += 1
  const id = String(lastWipe)
  let applied = false
  prepare(root, id, origin, reachOf(width, height, origin))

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
