import { useSyncExternalStore } from 'react'
import { CALM_ATTRIBUTE, CALM_KEY } from '@/lib/motion/calm-keys'
import { LESS_MOTION } from '@/lib/motion/use-media'

export { CALM_ATTRIBUTE, CALM_KEY }

/**
 * Less motion, for the whole site. The one place that decides it.
 *
 * A person asks for it in their device's settings or with the switch in the
 * footer (components/site/motion-switch.tsx); either is enough. The answer is
 * kept as `data-calm` on the root element, set before the first paint by the
 * script in the document head (lib/motion/arrive.ts), so the stylesheets and
 * every script read the same thing: scenes stand at their still frame, the
 * word in the headline stays the first one, and what arrives on scroll is
 * simply there.
 */
const CHANGED = 'calmchange'

/** What the switch was last set to in this tab, for a browser that will not store it. */
let chosen: boolean | null = null

/** Whether the device itself asks for less motion. */
export const deviceIsCalm = (): boolean => typeof window !== 'undefined' && (window.matchMedia?.(LESS_MOTION).matches ?? false)

/** Whether the switch in the footer is on. */
export function choseCalm(): boolean {
  if (chosen !== null) return chosen
  try {
    return window.localStorage.getItem(CALM_KEY) === '1'
  } catch {
    // Storage is closed (private browsing, a blocked cookie jar): the choice lasts for this page only.
    return false
  }
}

/** Whether motion is reduced now. False on the server. */
export const isCalm = (): boolean => typeof document !== 'undefined' && document.documentElement.hasAttribute(CALM_ATTRIBUTE)

/** Brings the root element in line with the device and the switch, and tells whoever listens if that changed anything. */
function settle() {
  const root = document.documentElement
  const calm = deviceIsCalm() || choseCalm()
  if (calm === root.hasAttribute(CALM_ATTRIBUTE)) return
  root.toggleAttribute(CALM_ATTRIBUTE, calm)
  // Nothing is held back for arrival any more: every block is simply there.
  if (calm) root.removeAttribute('data-motion')
  window.dispatchEvent(new Event(CHANGED))
}

/** Turns the switch on or off and remembers it. */
export function setCalm(on: boolean): void {
  chosen = on
  try {
    if (on) window.localStorage.setItem(CALM_KEY, '1')
    else window.localStorage.removeItem(CALM_KEY)
  } catch {
    // Not stored; `chosen` carries it until the page is left.
  }
  settle()
}

/** Calls `changed` whenever motion becomes reduced or free again, until the returned function is called. */
export function watchCalm(changed: () => void): () => void {
  const device = window.matchMedia?.(LESS_MOTION)
  window.addEventListener(CHANGED, changed)
  device?.addEventListener('change', settle)
  return () => {
    window.removeEventListener(CHANGED, changed)
    device?.removeEventListener('change', settle)
  }
}

const never = () => false

/** Whether motion is reduced, kept up to date. False on the server and while hydrating. */
export const useCalm = (): boolean => useSyncExternalStore(watchCalm, isCalm, never)

/** Whether the device asks for it, in which case the switch cannot turn it off. */
export function useDeviceCalm(): boolean {
  return useSyncExternalStore(watchCalm, deviceIsCalm, never)
}

/** For tests: forget what the switch was set to. */
export function forgetCalm(): void {
  chosen = null
}
