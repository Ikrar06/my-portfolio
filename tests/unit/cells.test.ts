// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CELLS, getActiveCell, START, subscribeCells, watchCells } from '@/lib/motion/cells'

describe('the section being read', () => {
  let report: (entries: Array<{ target: Element; isIntersecting: boolean }>) => void = () => {}
  const disconnect = vi.fn()

  beforeEach(() => {
    document.body.innerHTML = CELLS.map((id) => `<section id="${id}"></section>`).join('')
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

  afterEach(() => vi.unstubAllGlobals())

  const section = (id: string) => document.getElementById(id) as Element

  it('follows the reading line, tells whoever listens once per change, and starts over when left', () => {
    const heard = vi.fn()
    const unsubscribe = subscribeCells(heard)
    const stop = watchCells()
    report([{ target: section('intro'), isIntersecting: true }])
    expect(heard).not.toHaveBeenCalled()
    report([{ target: section('intro'), isIntersecting: false }, { target: section('work'), isIntersecting: true }])
    expect(getActiveCell()).toBe(1)
    expect(heard).toHaveBeenCalledTimes(1)
    stop()
    expect(getActiveCell()).toBe(START)
    expect(disconnect).toHaveBeenCalled()
    unsubscribe()
  })

  it('where two sections overlap takes the later, and between two keeps the last one read', () => {
    const stop = watchCells()
    report([{ target: section('about'), isIntersecting: true }, { target: section('leadership'), isIntersecting: true }])
    expect(getActiveCell()).toBe(4)
    report([{ target: section('about'), isIntersecting: false }, { target: section('leadership'), isIntersecting: false }])
    expect(getActiveCell()).toBe(4)
    stop()
  })

  it('does nothing where the browser cannot watch', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    watchCells()()
    expect(getActiveCell()).toBe(START)
  })
})
