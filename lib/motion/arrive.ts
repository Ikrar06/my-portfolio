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

/**
 * What arrives: marked blocks, section headings (with their rule and printed
 * title), images and figures that resolve, rows, the wordmark, the plotter's
 * head on the lead project's frame.
 */
export const ARRIVING = '[data-reveal]:not([data-reveal="print"]), .prose > h1, .prose > h2, main section > h2, .section-title, .work-row, [data-resolve], .wordmark-field, .plot-head'

/** A block is let in when its top is this far inside the window. */
export const ENTRY_MARGIN = '0px 0px -8% 0px'

/** Blocks that come into view together are let in this far apart, up to a limit. */
export const STAGGER_MS = 70
export const STAGGER_LIMIT = 4

/** If the page's script has not taken over by then, the holding back is lifted. */
export const RESCUE_MS = 4000

/**
 * Runs in the document head, before anything is painted: it turns the holding
 * back on only where it can be undone, and lifts it again if the script that
 * lets blocks in never arrives, so content is never left hidden.
 */
export const ARRIVE_SCRIPT = `(function(){try{var d=document.documentElement;if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.setAttribute('data-motion','');setTimeout(function(){if(!window.__arriving)d.removeAttribute('data-motion')},${RESCUE_MS})}catch(e){}})()`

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
        const passed = !entry.isIntersecting && entry.boundingClientRect.bottom < 0
        if (!entry.isIntersecting && !passed) continue
        if (entry.isIntersecting) {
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

/** How much of the hero must have scrolled away before the system figure opens by itself. */
export const HERO_OPEN_RATIO = 0.7

/** Marks the system figure as scrolled past while less than that share of the hero is on screen. */
export function watchHero(root: Pick<Document, 'querySelector'> = document): () => void {
  const hero = root.querySelector('.hero-screen')
  const figure = root.querySelector('.exploded')
  if (!hero || !figure || typeof IntersectionObserver !== 'function') return () => {}
  const observer = new IntersectionObserver(
    (entries) => {
      const ratio = entries.at(-1)?.intersectionRatio ?? 1
      figure.toggleAttribute('data-scrolled', ratio < HERO_OPEN_RATIO)
    },
    { threshold: [HERO_OPEN_RATIO] },
  )
  observer.observe(hero)
  return () => observer.disconnect()
}
