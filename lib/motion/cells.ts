/**
 * Which section of the landing page is being read. The one place that knows;
 * the header listens to it to mark its entry.
 */
export const CELLS = ['intro', 'work', 'experience', 'about', 'leadership', 'contact'] as const
export type CellId = (typeof CELLS)[number]

/** Also what the server renders: the first section is being read. */
export const START = 0

/** A section is being read while it crosses a line two fifths of the way down the window. */
const READING_LINE = '-40% 0px -60% 0px'

let active = START
const listeners = new Set<() => void>()

const set = (next: number) => {
  if (next === active) return
  active = next
  for (const listener of listeners) listener()
}

/** The place in CELLS of the section on the reading line. */
export const getActiveCell = () => active
export const getServerCell = () => START
export function subscribeCells(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Follows the sections of the page in the document now, until the returned function is called. */
export function watchCells(): () => void {
  if (typeof IntersectionObserver !== 'function') return () => {}
  const crossing = new Set<string>()

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) crossing.add(target.id)
        else crossing.delete(target.id)
      }
      // A section overlaps the one before it by its rounded top edge, so the later one is the one on top.
      const index = CELLS.findLastIndex((id) => crossing.has(id))
      if (index !== -1) set(index)
    },
    { rootMargin: READING_LINE },
  )
  for (const id of CELLS) {
    const section = document.getElementById(id)
    if (section) observer.observe(section)
  }

  return () => {
    observer.disconnect()
    set(START)
  }
}
