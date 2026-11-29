// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ARRIVE_SCRIPT, ARRIVING, RESCUE_MS, STAGGER_MS, watchArrivals } from '@/lib/motion/arrive'

type Report = { target: Element; isIntersecting: boolean; bottom: number }

/** A stand-in for the browser's observer that reports when the test says so. */
function stubObserver() {
  const state = { watched: new Set<Element>(), report: (() => {}) as (reports: Report[]) => void, options: {} as IntersectionObserverInit }
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: unknown[]) => void, options: IntersectionObserverInit) {
        state.options = options
        state.report = (reports) => callback(reports.map((r) => ({ target: r.target, isIntersecting: r.isIntersecting, boundingClientRect: { bottom: r.bottom } })))
      }
      observe(el: Element) { state.watched.add(el) }
      unobserve(el: Element) { state.watched.delete(el) }
      disconnect() { state.watched.clear() }
    },
  )
  return state
}

const runHeadScript = () => new Function(ARRIVE_SCRIPT)()

beforeEach(() => {
  document.documentElement.removeAttribute('data-motion')
  document.body.innerHTML = '<main><section><h2>Title</h2><p data-reveal id="a">A</p><p data-reveal id="b">B</p><p data-reveal id="c">C</p></section></main>'
  delete (window as { __arriving?: boolean }).__arriving
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the script in the document head', () => {
  it('holds blocks back only where they can be let in again', () => {
    stubObserver()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    runHeadScript()
    expect(document.documentElement.hasAttribute('data-motion')).toBe(true)
  })

  it('holds nothing back for a person who asked for less motion', () => {
    stubObserver()
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    runHeadScript()
    expect(document.documentElement.hasAttribute('data-motion')).toBe(false)
  })

  it('holds nothing back in a browser that cannot watch for arrival', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    Reflect.deleteProperty(window, 'IntersectionObserver')
    runHeadScript()
    expect(document.documentElement.hasAttribute('data-motion')).toBe(false)
  })

  it('lifts the holding back if the page script never takes over, so nothing stays hidden', () => {
    stubObserver()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    runHeadScript()
    vi.advanceTimersByTime(RESCUE_MS + 1)
    expect(document.documentElement.hasAttribute('data-motion')).toBe(false)
  })

  it('leaves it in force once the page script is watching', () => {
    stubObserver()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    runHeadScript()
    ;(window as { __arriving?: boolean }).__arriving = true
    vi.advanceTimersByTime(RESCUE_MS + 1)
    expect(document.documentElement.hasAttribute('data-motion')).toBe(true)
  })
})

describe('letting blocks in', () => {
  const block = (id: string) => document.getElementById(id)!

  it('watches nothing when nothing is held back', () => {
    const observer = stubObserver()
    watchArrivals()
    expect(observer.watched.size).toBe(0)
  })

  it('watches every block that arrives and has not been seen', () => {
    const observer = stubObserver()
    document.documentElement.setAttribute('data-motion', '')
    block('c').setAttribute('data-seen', '')
    watchArrivals()
    expect(observer.watched.size).toBe(document.querySelectorAll(ARRIVING).length - 1)
    expect(observer.watched.has(block('c'))).toBe(false)
  })

  it('marks a block seen once it is in view, lets blocks that come together in a little apart, and stops watching them', () => {
    const observer = stubObserver()
    document.documentElement.setAttribute('data-motion', '')
    watchArrivals()
    observer.report([
      { target: block('a'), isIntersecting: true, bottom: 400 },
      { target: block('b'), isIntersecting: true, bottom: 500 },
      { target: block('c'), isIntersecting: false, bottom: 1400 },
    ])
    expect(block('a').getAttribute('data-seen')).toBe('')
    expect(block('a').style.getPropertyValue('--arrive-delay')).toBe('0ms')
    expect(block('b').style.getPropertyValue('--arrive-delay')).toBe(`${STAGGER_MS}ms`)
    // Still below the window: held back and still watched.
    expect(block('c').hasAttribute('data-seen')).toBe(false)
    expect(observer.watched.has(block('c'))).toBe(true)
    expect(observer.watched.has(block('a'))).toBe(false)
  })

  it('marks a block that is already above the window as passed, with no arrival', () => {
    const observer = stubObserver()
    document.documentElement.setAttribute('data-motion', '')
    watchArrivals()
    observer.report([{ target: block('a'), isIntersecting: false, bottom: -20 }])
    expect(block('a').getAttribute('data-seen')).toBe('passed')
  })

  it('stops watching when asked', () => {
    const observer = stubObserver()
    document.documentElement.setAttribute('data-motion', '')
    const stop = watchArrivals()
    stop()
    expect(observer.watched.size).toBe(0)
  })
})
