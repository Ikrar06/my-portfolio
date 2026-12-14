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

/** Blocks that come into view together are let in this far apart, up to a limit. */
export const STAGGER_MS = stagger.base * 1000
export const STAGGER_LIMIT = 4

/** If the page's script has not taken over by then, the holding back is lifted. */
export const RESCUE_MS = 4000

/**
 * Runs in the document head, before anything is painted. For a person who
 * asked for less motion, on their device or with the switch in the footer, it
 * marks the page calm (lib/motion/calm.ts) and holds nothing back. Otherwise it turns the holding
 * back on only where it can be undone, and lifts it again if the script that
 * lets blocks in never arrives, so content is never left hidden.
 */
export const ARRIVE_SCRIPT = `(function(){try{var d=document.documentElement,c=matchMedia('(prefers-reduced-motion: reduce)').matches;try{c=c||localStorage.getItem('${CALM_KEY}')==='1'}catch(e){}if(c){d.setAttribute('${CALM_ATTRIBUTE}','');return}if(!('IntersectionObserver' in window))return;d.setAttribute('data-motion','');setTimeout(function(){if(!window.__arriving)d.removeAttribute('data-motion')},${RESCUE_MS})}catch(e){}})()`

type Root = Pick<Document, 'querySelectorAll' | 'documentElement'>

/**
 * Watches every arriving block that has not been seen yet and marks it seen
 * when it comes into view. A block already above the window is marked at once,
 * with no arrival: it was passed, not reached. Returns how to stop watching.
 */
export function watchArrivals(root: Root = document): () => void {
  if (!root.documentElement.hasAttribute('data-motion') || typeof IntersectionObserver !== 'function') return () => {}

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
    { rootMargin: ENTRY_MARGIN, threshold: 0.01 },
  )
  for (const block of root.querySelectorAll(ARRIVING)) if (!block.hasAttribute('data-seen')) observer.observe(block)
  return () => observer.disconnect()
}
