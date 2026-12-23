// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ARRIVE_SCRIPT, ARRIVING, LATE_MS, PLAY_MARGIN, RESCUE_MS, STAGGER_MS, watchArrivals } from '@/lib/motion/arrive'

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

  /** Where the test says a block lies; jsdom has no layout of its own. */
  const placeAt = (id: string, top: number) => {
    block(id).getBoundingClientRect = () => ({ top, bottom: top + 40, left: 0, right: 100, width: 100, height: 40, x: 0, y: top, toJSON: () => ({}) })
  }

  it('lets in at once, with no arrival, a block in or above the window that no report ever came for', () => {
    const observer = stubObserver()
    document.documentElement.setAttribute('data-motion', '')
    placeAt('a', 120)
    placeAt('b', -400)
    placeAt('c', window.innerHeight + 600)
    watchArrivals()
    vi.advanceTimersByTime(LATE_MS - 1)
    expect(block('a').hasAttribute('data-seen')).toBe(false)
    vi.advanceTimersByTime(1)
    expect(block('a').getAttribute('data-seen')).toBe('passed')
    expect(block('b').getAttribute('data-seen')).toBe('passed')
    expect(observer.watched.has(block('a'))).toBe(false)
    // Below the window it waits for the reader, as before.
    expect(block('c').hasAttribute('data-seen')).toBe(false)
    expect(observer.watched.has(block('c'))).toBe(true)
    expect(LATE_MS).toBe(1500)
  })

  it('lets a block that plays as it arrives in only once it stands well inside the window', () => {
    block('c').setAttribute('data-reveal', 'flow')
    const observer = stubObserver()
    const margins: (string | undefined)[] = []
    const Stub = IntersectionObserver
    vi.stubGlobal(
      'IntersectionObserver',
      class extends Stub {
        constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit) {
          super(callback, options)
          margins.push(options.rootMargin)
        }
      },
    )
    document.documentElement.setAttribute('data-motion', '')
    placeAt('a', window.innerHeight * 0.8)
    placeAt('b', window.innerHeight + 600)
    placeAt('c', window.innerHeight * 0.8)
    watchArrivals()
    expect(margins).toContain(PLAY_MARGIN)
    vi.advanceTimersByTime(LATE_MS)
    expect(block('a').getAttribute('data-seen')).toBe('passed')
    // In the window but low in it: its words are there, and its start is still to come.
    expect(block('c').hasAttribute('data-seen')).toBe(false)
    expect(observer.watched.has(block('c'))).toBe(true)
  })

  it('leaves a block that already arrived as it is', () => {
    const observer = stubObserver()
    document.documentElement.setAttribute('data-motion', '')
    placeAt('a', 120)
    watchArrivals()
    observer.report([{ target: block('a'), isIntersecting: true, bottom: 160 }])
    vi.advanceTimersByTime(LATE_MS)
    expect(block('a').getAttribute('data-seen')).toBe('')
  })

  it('waits for the page to finish loading before it counts', () => {
    stubObserver()
    document.documentElement.setAttribute('data-motion', '')
    placeAt('a', 120)
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')
    watchArrivals()
    vi.advanceTimersByTime(LATE_MS * 2)
    expect(block('a').hasAttribute('data-seen')).toBe(false)
    state.mockReturnValue('complete')
    window.dispatchEvent(new Event('load'))
    vi.advanceTimersByTime(LATE_MS)
    expect(block('a').getAttribute('data-seen')).toBe('passed')
  })

  it('lets nothing in once it was told to stop', () => {
    stubObserver()
    document.documentElement.setAttribute('data-motion', '')
    placeAt('a', 120)
    watchArrivals()()
    vi.advanceTimersByTime(LATE_MS)
    expect(block('a').hasAttribute('data-seen')).toBe(false)
  })

  it('stops watching when asked', () => {
    const observer = stubObserver()
    document.documentElement.setAttribute('data-motion', '')
    const stop = watchArrivals()
    stop()
    expect(observer.watched.size).toBe(0)
  })
})
