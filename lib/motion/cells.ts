import { LESS_MOTION } from '@/lib/motion/use-media'

/**
 * The landing page read as a notebook: each section is a cell that runs once,
 * when the reader first reaches it. This is the one place that knows which
 * cell is being read; the rail, the marks beside the titles and the header
 * all listen to it.
 */
export const CELLS = ['intro', 'work', 'experience', 'about', 'leadership', 'contact'] as const
export type CellId = (typeof CELLS)[number]

export type CellState = {
  /** The cell on the reading line. */
  active: number
  /** The furthest cell reached so far; -1 before the first. */
  ran: number
  /** Whether the active cell is still making its entrance. */
  running: boolean
}

/** Also what the server renders: the first cell is being read, the rest wait. */
export const START: CellState = { active: 0, ran: -1, running: false }

/** The longest a section's entrance counts as running (REDESIGN.md, 7.4). */
export const RUN_MS = 1200

/** A section is being read while it crosses a line two fifths of the way down the window. */
const READING_LINE = '-40% 0px -60% 0px'

/** The state after the reading line enters a cell. A cell runs only the first time, and not where motion is unwanted. */
export const visit = (state: CellState, index: number, lessMotion: boolean): CellState => ({
  active: index,
  ran: Math.max(state.ran, index),
  running: index > state.ran && !lessMotion,
})

/** What stands between a cell's brackets. A cell jumped over counts as run. */
export function cellContent({ active, ran, running }: CellState, index: number): 'eyes' | 'running' | 'empty' | number {
  if (index === active) return running ? 'running' : 'eyes'
  return index <= ran ? index + 1 : 'empty'
}

let state = START
const listeners = new Set<() => void>()

const set = (next: CellState) => {
  state = next
  for (const listener of listeners) listener()
}

export const getCells = () => state
export const getServerCells = () => START
export function subscribeCells(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Follows the sections of the page in the document now, until the returned function is called. */
export function watchCells(): () => void {
  if (typeof IntersectionObserver !== 'function') return () => {}
  const crossing = new Set<string>()
  let timer: ReturnType<typeof setTimeout> | undefined

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) crossing.add(target.id)
        else crossing.delete(target.id)
      }
      // A section overlaps the one before it by its rounded top edge, so the later one is the one on top.
      const index = CELLS.findLastIndex((id) => crossing.has(id))
      if (index === -1 || (index === state.active && state.ran >= index)) return
      clearTimeout(timer)
      set(visit(state, index, window.matchMedia?.(LESS_MOTION).matches ?? false))
      if (state.running) timer = setTimeout(() => set({ ...state, running: false }), RUN_MS)
    },
    { rootMargin: READING_LINE },
  )
  for (const id of CELLS) {
    const section = document.getElementById(id)
    if (section) observer.observe(section)
  }

  return () => {
    clearTimeout(timer)
    observer.disconnect()
    set(START)
  }
}
