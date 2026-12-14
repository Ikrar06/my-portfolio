/** The blocks of the page that set a ground; parts that lie over the page and borrow one are marked data-overlay. */
const BLOCKS = '[data-ground]:not([data-overlay])'

/**
 * Reports the ground of the block under an element that stays put while the
 * page moves, so it can be drawn in colours that show there. One observer
 * watches a single line through the element's middle: nothing runs while the
 * page scrolls, only when an edge passes that line.
 */
export function watchGround(el: Element, report: (ground: string) => void): () => void {
  if (typeof IntersectionObserver !== 'function') return () => {}
  let observer: IntersectionObserver | undefined

  const watch = () => {
    observer?.disconnect()
    const box = el.getBoundingClientRect()
    const line = Math.round(box.top + box.height / 2)
    const blocks = [...document.querySelectorAll<HTMLElement>(BLOCKS)]
    const under = new Set<Element>()
    observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) under.add(target)
          else under.delete(target)
        }
        // Where two blocks overlap the later one lies on top.
        const ground = blocks.findLast((block) => under.has(block))?.dataset.ground
        if (ground) report(ground)
      },
      { rootMargin: `${-line}px 0px ${line + 1 - window.innerHeight}px 0px` },
    )
    for (const block of blocks) observer.observe(block)
  }

  watch()
  window.addEventListener('resize', watch)
  return () => {
    window.removeEventListener('resize', watch)
    observer?.disconnect()
  }
}
