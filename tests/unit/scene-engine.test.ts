// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sceneTiming } from '@/lib/motion/tokens'
import { frozenAt, holdScenes, playScene } from '@/lib/scene/engine'

let frames: FrameRequestCallback[] = []
let see: (el: Element, ratio: number) => void = () => {}
let less = false
let fine = true
let changed: (() => void)[] = []
let now = 0

const tick = (ms: number) => {
  now += ms
  const due = frames
  frames = []
  due.forEach((frame) => frame(now))
}
const run = (ms: number) => { for (let spent = 0; spent < ms; spent += 20) tick(20) }

beforeEach(() => {
  frames = []
  changed = []
  less = false
  fine = true
  now = 1000
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame))
  vi.stubGlobal('cancelAnimationFrame', () => { frames = [] })
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce') ? less : fine,
    addEventListener: (_: string, listener: () => void) => changed.push(listener),
    removeEventListener: () => { changed = [] },
  }))
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: IntersectionObserverCallback) {
      see = (target, intersectionRatio) => callback([{ target, intersectionRatio, isIntersecting: intersectionRatio > 0 } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  // Less motion is kept on the root element (lib/motion/calm.ts); one test's wish is not the next one's.
  document.documentElement.removeAttribute('data-calm')
  window.history.replaceState(null, '', '/')
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

const scene = () => {
  const seen: number[] = []
  return { seen, frame: (t: number) => void seen.push(t), lean: vi.fn(), still: 8 }
}

describe('the engine of the scenes', () => {
  it('runs a scene only while it is on screen, and starts it over when it comes back', () => {
    const el = document.createElement('div')
    const one = { ...scene(), opens: 0 }
    const stop = playScene(el, one, null)
    expect(one.seen).toEqual([0])
    expect(frames).toHaveLength(0)
    see(el, 0.1)
    expect(frames).toHaveLength(0)
    see(el, 0.5)
    run(1000)
    expect(one.seen.at(-1)).toBeCloseTo(0.98)
    see(el, 0)
    expect(frames).toHaveLength(0)
    expect(one.seen.at(-1)).toBe(0)
    see(el, 0.5)
    run(100)
    expect(one.seen.at(-1)).toBeCloseTo(0.08)
    stop()
    expect(frames).toHaveLength(0)
  })

  it('opens a scene on the whole picture the page was sent with, holds it a moment, and only then goes on from there', () => {
    const el = document.createElement('div')
    const one = scene()
    const stop = playScene(el, one, null)
    // The page shows `still` before any script runs. Nothing is seen to jump when the script arrives.
    expect(new Set(one.seen)).toEqual(new Set([8]))
    see(el, 1)
    run(sceneTiming.hold * 1000 - 100)
    expect(new Set(one.seen)).toEqual(new Set([8]))
    run(600)
    expect(one.seen.at(-1)).toBeGreaterThan(8.3)
    expect(one.seen.at(-1)).toBeLessThan(8.6)
    // Out of sight it goes back to that picture, for the next time it comes into view.
    see(el, 0)
    expect(one.seen.at(-1)).toBe(8)
    stop()
  })

  it('stands still while what it is in is held, wherever its story is, and goes on from there', () => {
    const [card, el, other] = [document.createElement('article'), document.createElement('div'), document.createElement('div')]
    card.append(el)
    const [one, two] = [{ ...scene(), opens: 0 }, { ...scene(), opens: 0 }]
    const stops = [playScene(el, one, null), playScene(other, two, null)]
    see(el, 1)
    see(other, 1)
    run(500)
    const at = one.seen.at(-1)!
    holdScenes(card, true)
    run(500)
    expect(one.seen.at(-1)).toBe(at)
    // Only that one: the others play on.
    expect(two.seen.at(-1)).toBeGreaterThan(0.9)
    // Scrolled away and back it is still where it was left.
    see(el, 0)
    see(el, 1)
    run(200)
    expect(one.seen.at(-1)).toBe(at)
    holdScenes(card, false)
    run(200)
    expect(one.seen.at(-1)).toBeGreaterThan(at)
    expect(one.seen.at(-1)! - at).toBeLessThan(0.3)
    stops.forEach((stop) => stop())
  })

  it('needs no frame at all when every scene on screen is held, and holds one that joins later', () => {
    const [card, el] = [document.createElement('article'), document.createElement('div')]
    card.append(el)
    holdScenes(card, true)
    const one = scene()
    const stop = playScene(el, one, null)
    see(el, 1)
    expect(frames).toHaveLength(0)
    expect(new Set(one.seen)).toEqual(new Set([8]))
    holdScenes(card, false)
    expect(frames).toHaveLength(1)
    stop()
  })

  it('drives every scene from one loop', () => {
    const [a, b] = [document.createElement('div'), document.createElement('div')]
    const [one, two] = [{ ...scene(), opens: 0 }, { ...scene(), opens: 0 }]
    const stops = [playScene(a, one, null), playScene(b, two, null)]
    see(a, 1)
    see(b, 1)
    expect(frames).toHaveLength(1)
    run(200)
    expect(frames).toHaveLength(1)
    expect(two.seen.at(-1)).toBeCloseTo(one.seen.at(-1)!)
    stops.forEach((stop) => stop())
  })

  it('waits while the tab is hidden and goes on from there, without a jump', () => {
    const el = document.createElement('div')
    const one = scene()
    const stop = playScene(el, one, null)
    see(el, 1)
    run(500)
    const before = one.seen.at(-1)!
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames).toHaveLength(0)
    now += 60_000
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
    run(40)
    expect(one.seen.at(-1)! - before).toBeLessThan(0.1)
    stop()
  })

  it('stands at the moment in the address', () => {
    window.history.replaceState(null, '', '/?t=3.25')
    const one = scene()
    playScene(document.createElement('div'), one, null)()
    expect(one.seen).toEqual([3.25])
    expect(frames).toHaveLength(0)
    expect([frozenAt('?t=0'), frozenAt('?t=2.5'), frozenAt(''), frozenAt('?t='), frozenAt('?t=abc'), frozenAt('?t=-1')]).toEqual([0, 2.5, null, null, null, null])
  })

  it('shows one whole picture for a person who asked for less motion, also when they ask for it later', () => {
    const el = document.createElement('div')
    const one = scene()
    const stop = playScene(el, one, null)
    see(el, 1)
    run(200)
    less = true
    changed.forEach((listener) => listener())
    expect(one.seen.at(-1)).toBe(8)
    expect(frames).toHaveLength(0)
    stop()
  })

  it('leans towards a fine pointer over the card and straightens when it leaves; a finger does nothing', () => {
    const [el, card] = [document.createElement('div'), document.createElement('div')]
    card.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect
    const one = scene()
    const stop = playScene(el, one, card)
    see(el, 1)
    const move = (pointerType: string) => card.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: 200, clientY: 0, pointerType }))
    move('touch')
    run(100)
    expect(one.lean).toHaveBeenCalledTimes(1)
    move('mouse')
    run(1500)
    const [x, y] = one.lean.mock.lastCall!
    expect(x).toBeCloseTo(1, 1)
    expect(y).toBeCloseTo(-1, 1)
    card.dispatchEvent(new Event('pointerleave'))
    run(1500)
    expect(one.lean.mock.lastCall![0]).toBeCloseTo(0, 1)
    stop()
  })
})
