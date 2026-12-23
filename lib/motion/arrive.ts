import { CALM_ATTRIBUTE, CALM_KEY } from './calm-keys'
import { stagger } from './tokens'

/**
 * Arrival on scroll, without tying anything to the scroll position.
 *
 * A block that arrives is held back while it is below the window and let in
 * once, with a short transition, the first time it comes into view. After that
 * it is static: nothing animates while the page scrolls, which is what keeps
 * scrolling smooth. `data-motion` on the root says the holding back is in
 * force; without it (no JavaScript, reduced motion, an old browser) every
 * block is simply there.
 */

/** What arrives: marked blocks, the headings of running text, section titles (printed row by row) and the rows of a list. */
export const ARRIVING = '[data-reveal]:not([data-reveal="print"]), .prose > h2, .section-title, .work-row'

/**
 * A block is let in when its top is this far inside the window. Upwards the
 * margin has no end, so a block that a jump went past is reported as well.
 */
export const ENTRY_MARGIN = '1000000px 0px -8% 0px'

/**
 * A block that plays something as it arrives: a flow, whose ball rides its
 * track once. Nothing on it is hidden while it waits, so it waits until its
 * top is above this share of the window and the start is not missed.
 */
export const PLAYING = '[data-reveal="flow"]'
const PLAY_LINE = 0.7
export const PLAY_MARGIN = `1000000px 0px -${Math.round((1 - PLAY_LINE) * 100)}% 0px`

/** Blocks that come into view together are let in this far apart, up to a limit. */
export const STAGGER_MS = stagger.base * 1000
export const STAGGER_LIMIT = 4

/** If the page's script has not taken over by then, the holding back is lifted. */
export const RESCUE_MS = 4000

/**
 * A block in or above the window that still has not been let in this long
 * after the page loaded is let in at once, with no arrival. The observer only
 * reports when the browser paints, and a tab opened in the background, or a
 * renderer taking a picture of the page, may never paint a frame.
 */
export const LATE_MS = 1500

/** Runs `then` once the page has loaded and `ms` more have passed. Returns how to call it off. */
export function afterLoad(ms: number, then: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const start = () => {
    timer = setTimeout(then, ms)
  }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
  return () => {
    window.removeEventListener('load', start)
    clearTimeout(timer)
  }
}

/** Whether an element lies in the window or above it, by its layout alone; one that plays has to lie above its line. */
export const reached = (el: Element): boolean =>
  el.getBoundingClientRect().top < window.innerHeight * (el.matches(PLAYING) ? PLAY_LINE : 1)

/**
 * Runs in the document head, before anything is painted. For a person who
 * asked for less motion, on their device or with the switch in the footer, it
 * marks the page calm (lib/motion/calm.ts) and holds nothing back. Otherwise it turns the holding
 * back on only where it can be undone, and lifts it again if the script that
 * lets blocks in never arrives, so content is never left hidden.
 */
export const ARRIVE_SCRIPT = `(function(){try{var d=document.documentElement,c=matchMedia('(prefers-reduced-motion: reduce)').matches;try{c=c||localStorage.getItem('${CALM_KEY}')==='1'}catch(e){}if(c){d.setAttribute('${CALM_ATTRIBUTE}','');return}if(!('IntersectionObserver' in window))return;d.setAttribute('data-motion','');setTimeout(function(){if(!window.__arriving)d.removeAttribute('data-motion')},${RESCUE_MS})}catch(e){}})()`

type Root = Pick<Document, 'querySelectorAll' | 'documentElement'>

/** Lets each of these blocks in once, when it comes past the margin. */
function observe(blocks: readonly Element[], rootMargin: string): IntersectionObserver {
  const observer = new IntersectionObserver(
    (entries) => {
      let arriving = 0
      for (const entry of entries) {
        const block = entry.target as HTMLElement
        const passed = entry.boundingClientRect.bottom < 0
        if (!entry.isIntersecting && !passed) continue
        if (!passed) {
          block.style.setProperty('--arrive-delay', `${Math.min(arriving, STAGGER_LIMIT) * STAGGER_MS}ms`)
          arriving += 1
        }
        block.setAttribute('data-seen', passed ? 'passed' : '')
        observer.unobserve(block)
      }
    },
    { rootMargin, threshold: 0.01 },
  )
  for (const block of blocks) observer.observe(block)
  return observer
}

/**
 * Watches every arriving block that has not been seen yet and marks it seen
 * when it comes into view. A block already above the window is marked at once,
 * with no arrival: it was passed, not reached. One that no report came for by
 * LATE_MS after load, though it is in the window, is marked passed too.
 * Returns how to stop watching.
 */
export function watchArrivals(root: Root = document): () => void {
  if (!root.documentElement.hasAttribute('data-motion') || typeof IntersectionObserver !== 'function') return () => {}

  const waiting = [...root.querySelectorAll(ARRIVING)].filter((block) => !block.hasAttribute('data-seen'))
  const playing = waiting.filter((block) => block.matches(PLAYING))
  const observers = [
    ...(playing.length > 0 ? [observe(playing, PLAY_MARGIN)] : []),
    observe(waiting.filter((block) => !block.matches(PLAYING)), ENTRY_MARGIN),
  ]

  // Nothing in or above the window is held back for good: what no report came for is simply there.
  const cancel = afterLoad(LATE_MS, () => {
    for (const block of root.querySelectorAll(ARRIVING)) {
      if (block.hasAttribute('data-seen') || !reached(block)) continue
      block.setAttribute('data-seen', 'passed')
      for (const observer of observers) observer.unobserve(block)
    }
  })
  return () => {
    cancel()
    for (const observer of observers) observer.disconnect()
  }
}
