// @vitest-environment jsdom
import { act, render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SectionMark } from '@/components/landing/section-mark'
import { MotionProvider } from '@/components/motion/motion-provider'
import { selTiming } from '@/lib/motion/tokens'

type Entry = { isIntersecting: boolean; boundingClientRect: { bottom: number } }
const BELOW: Entry = { isIntersecting: false, boundingClientRect: { bottom: 2000 } }
const INSIDE: Entry = { isIntersecting: true, boundingClientRect: { bottom: 400 } }
/** The margin of the observer has no end upwards, so what was passed is reported as inside it. */
const ABOVE: Entry = { isIntersecting: true, boundingClientRect: { bottom: -10 } }

describe('SectionMark', () => {
  let calm = false
  let report: (entries: Entry[]) => void = () => {}
  const disconnect = vi.fn()

  beforeEach(() => {
    calm = false
    document.documentElement.removeAttribute('data-calm')
    disconnect.mockReset()
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', () => ({ matches: calm, addEventListener: () => {}, removeEventListener: () => {} }))
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: typeof report) { report = callback }
      observe() {}
      disconnect = disconnect
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  const node = <MotionProvider><SectionMark number={2} /></MotionProvider>
  const mark = (root: Element) => root.querySelector('.section-mark') as HTMLElement
  const say = (entry: Entry) => act(() => report([entry]))

  it('is empty below the window, runs on arrival for 1.2 seconds at most, and then keeps its number', () => {
    const { container } = render(node)
    say(BELOW)
    expect(mark(container)).toHaveAttribute('data-phase', 'empty')
    say(INSIDE)
    expect(mark(container)).toHaveAttribute('data-phase', 'running')
    expect(disconnect).toHaveBeenCalled()
    // The star still has to leave within the 1.2 seconds.
    act(() => void vi.advanceTimersByTime((selTiming.cellRun - selTiming.contentOut) * 1000))
    expect(mark(container)).toHaveAttribute('data-phase', 'done')
    expect(selTiming.cellRun).toBe(1.2)
  })

  it('has its number when no report comes, as in a hidden tab, once 1.5 seconds have passed and it is in the window', () => {
    const { container } = render(node)
    act(() => void vi.advanceTimersByTime(1499))
    expect(mark(container)).toHaveAttribute('data-phase', 'server')
    act(() => void vi.advanceTimersByTime(1))
    expect(mark(container)).toHaveAttribute('data-phase', 'done')
    expect(mark(container)).toHaveTextContent('2')
  })

  it('keeps waiting for the reader when no report comes and it lies below the window', () => {
    const below = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: 5000, bottom: 5040, left: 0, right: 40, width: 40, height: 40, x: 0, y: 5000, toJSON: () => ({}) })
    const { container } = render(node)
    act(() => void vi.advanceTimersByTime(3000))
    expect(mark(container)).toHaveAttribute('data-phase', 'server')
    below.mockRestore()
  })

  it('has its number at once when the page opens below it', () => {
    const { container } = render(node)
    say(ABOVE)
    expect(mark(container)).toHaveAttribute('data-phase', 'done')
    expect(mark(container)).toHaveTextContent('2')
  })

  it('has its number at once when a jump goes past it, with no star', () => {
    const { container } = render(node)
    say(BELOW)
    say(ABOVE)
    expect(mark(container)).toHaveAttribute('data-phase', 'done')
    expect(container.querySelector('.sel-star')).toBeNull()
    expect(mark(container)).toHaveTextContent('2')
  })

  it('is its number from the start for less motion, and in the page as it is sent', () => {
    calm = true
    document.documentElement.setAttribute('data-calm', '')
    const { container } = render(node)
    expect(mark(container)).toHaveAttribute('data-phase', 'done')
    expect(mark(container)).toHaveTextContent('2')
    expect(renderToString(node)).toContain('>2</text>')
  })

  it('is decoration, has no eyes, and leaves no timer behind', () => {
    const { container, unmount } = render(node)
    expect(mark(container)).toHaveAttribute('aria-hidden', 'true')
    for (const entry of [BELOW, INSIDE]) {
      say(entry)
      expect(container.querySelector('.sel-lids, a, button')).toBeNull()
    }
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
