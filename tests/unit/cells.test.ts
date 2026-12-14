// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CELLS, cellContent, getCells, RUN_MS, START, subscribeCells, visit, watchCells } from '@/lib/motion/cells'

describe('what a cell shows', () => {
  it('has the six sections that get a marker, in page order', () => {
    expect(CELLS).toEqual(['intro', 'work', 'experience', 'about', 'leadership', 'contact'])
  })

  it('is empty before it is reached, runs on arrival, has eyes while it is read, and keeps its number after', () => {
    const arrived = visit(visit(START, 0, true), 1, false)
    expect(cellContent(arrived, 0)).toBe(1)
    expect(cellContent(arrived, 1)).toBe('running')
    expect(cellContent(arrived, 2)).toBe('empty')
    expect(cellContent({ ...arrived, running: false }, 1)).toBe('eyes')
  })

  it('runs once: going back to a cell does not run it again, and later cells keep their numbers', () => {
    const back = visit({ active: 3, ran: 3, running: false }, 1, false)
    expect(back).toEqual({ active: 1, ran: 3, running: false })
    expect(cellContent(back, 3)).toBe(4)
  })

  it('numbers the cells jumped over', () => {
    const jumped = visit(START, 5, true)
    expect([0, 1, 2, 3, 4].map((index) => cellContent(jumped, index))).toEqual([1, 2, 3, 4, 5])
  })

  it('never runs for a person who asked for less motion', () => {
    expect(visit(START, 2, true).running).toBe(false)
  })
})

describe('watching the page', () => {
  let report: (entries: Array<{ target: Element; isIntersecting: boolean }>) => void = () => {}
  const disconnect = vi.fn()
  let less = false

  beforeEach(() => {
    less = false
    vi.useFakeTimers()
    document.body.innerHTML = CELLS.map((id) => `<section id="${id}"></section>`).join('')
    vi.stubGlobal('matchMedia', () => ({ matches: less }))
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: typeof report) {
          report = callback
        }
        observe() {}
        disconnect = disconnect
      },
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  const section = (id: string) => document.getElementById(id) as Element

  it('follows the section on the reading line, and stops running it after its entrance', () => {
    const heard = vi.fn()
    const unsubscribe = subscribeCells(heard)
    const stop = watchCells()
    report([{ target: section('intro'), isIntersecting: true }])
    report([{ target: section('intro'), isIntersecting: false }, { target: section('work'), isIntersecting: true }])
    expect(getCells()).toEqual({ active: 1, ran: 1, running: true })
    vi.advanceTimersByTime(RUN_MS)
    expect(getCells().running).toBe(false)
    expect(heard).toHaveBeenCalled()
    stop()
    expect(getCells()).toEqual(START)
    expect(disconnect).toHaveBeenCalled()
    unsubscribe()
  })

  it('where two sections overlap takes the later, and between two keeps the last one read', () => {
    const stop = watchCells()
    report([{ target: section('about'), isIntersecting: true }, { target: section('leadership'), isIntersecting: true }])
    expect(getCells().active).toBe(4)
    report([{ target: section('about'), isIntersecting: false }, { target: section('leadership'), isIntersecting: false }])
    expect(getCells().active).toBe(4)
    stop()
  })

  it('goes straight to the eyes under reduced motion', () => {
    less = true
    const stop = watchCells()
    report([{ target: section('work'), isIntersecting: true }])
    expect(getCells()).toEqual({ active: 1, ran: 1, running: false })
    stop()
  })

  it('does nothing where the browser cannot watch', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    watchCells()()
    expect(getCells()).toEqual(START)
  })
})
