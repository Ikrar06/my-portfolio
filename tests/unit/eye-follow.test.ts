// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { approach, followPointer, glance, lookAt } from '@/lib/motion/eye-follow'
import { selTiming } from '@/lib/motion/tokens'

const { x: MAX_X, y: MAX_Y } = selTiming.eyeFollowMax

describe('where the eyes look', () => {
  it('looks straight ahead at a pointer on the face itself', () => {
    expect(glance(0, 0, 100)).toEqual({ x: 0, y: 0 })
  })

  it('never looks further than the spec allows', () => {
    for (const [dx, dy] of [[9999, 0], [-9999, 0], [0, 9999], [700, -700]]) {
      const look = glance(dx, dy, 100)
      expect(Math.abs(look.x)).toBeLessThanOrEqual(MAX_X)
      expect(Math.abs(look.y)).toBeLessThanOrEqual(MAX_Y)
    }
    expect(glance(9999, 0, 100).x).toBeCloseTo(MAX_X)
    expect(glance(0, -9999, 100).y).toBeCloseTo(-MAX_Y)
  })

  it('closes the same share of the distance in the same time, however it is cut into frames', () => {
    const once = approach(0, 4, 0.032)
    const twice = approach(approach(0, 4, 0.016), 4, 0.016)
    expect(twice).toBeCloseTo(once)
  })
})

describe('the loop', () => {
  let frames: FrameRequestCallback[] = []
  let report: (entries: { target: Element; isIntersecting: boolean }[]) => void = () => {}
  const move = (x: number) => window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: 0 }))
  const run = (count: number) => {
    for (let i = 0; i < count && frames.length; i += 1) frames.splice(0).forEach((frame) => frame(1000 + (time += 16)))
  }
  let time = 0

  beforeEach(() => {
    frames = []
    time = 0
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame))
    vi.stubGlobal('cancelAnimationFrame', () => { frames = [] })
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: typeof report) { report = callback }
      observe(target: Element) { report([{ target, isIntersecting: true }]) }
      unobserve() {}
      disconnect() {}
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('shares one frame between every pair of eyes and rests once they have settled', () => {
    const faces = [0, 1].map(() => document.body.appendChild(document.createElement('div')))
    const looks = faces.map(() => vi.fn())
    const stops = faces.map((face, i) => followPointer(face, looks[i]))
    move(5000)
    expect(frames).toHaveLength(1)
    run(400)
    expect(looks[0].mock.lastCall?.[0]).toBeCloseTo(MAX_X, 1)
    expect(looks[1]).toHaveBeenCalled()
    expect(frames).toHaveLength(0)
    stops.forEach((stop) => stop())
  })

  it('does nothing for a face that is off screen, or after it is gone', () => {
    const face = document.body.appendChild(document.createElement('div'))
    const look = vi.fn()
    const stop = followPointer(face, look)
    report([{ target: face, isIntersecting: false }])
    move(5000)
    expect(frames).toHaveLength(0)
    report([{ target: face, isIntersecting: true }])
    stop()
    move(4000)
    expect(frames).toHaveLength(0)
    // Only the eyes being put back straight when the face stops following.
    expect(look.mock.calls).toEqual([[0, 0]])
  })

  it('looks ahead again when the pointer leaves the window', () => {
    const face = document.body.appendChild(document.createElement('div'))
    const look = vi.fn()
    const stop = followPointer(face, look)
    move(5000)
    run(400)
    document.documentElement.dispatchEvent(new Event('pointerleave'))
    run(400)
    expect(look.mock.lastCall?.[0]).toBeCloseTo(0, 1)
    stop()
  })

  it('asks for no frames while the tab is hidden, and goes on when it is back', () => {
    const face = document.body.appendChild(document.createElement('div'))
    const stop = followPointer(face, vi.fn())
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    move(5000)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames).toHaveLength(0)
    hidden.mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames).toHaveLength(1)
    stop()
    hidden.mockRestore()
  })

  it('looks at what holds the keyboard focus instead of the pointer, and back when it lets go', () => {
    const face = document.body.appendChild(document.createElement('div'))
    const target = document.body.appendChild(document.createElement('a'))
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({ left: -5000, top: 0, width: 10, height: 10 } as DOMRect)
    const look = vi.fn()
    const stop = followPointer(face, look)
    move(5000)
    lookAt(target)
    run(400)
    expect(look.mock.lastCall?.[0]).toBeCloseTo(-MAX_X, 1)
    lookAt(null)
    run(400)
    expect(look.mock.lastCall?.[0]).toBeCloseTo(MAX_X, 1)
    stop()
  })

  it('looks at a pointer that is already there when a face scrolls into view', () => {
    const face = document.body.appendChild(document.createElement('div'))
    const look = vi.fn()
    const stop = followPointer(face, look)
    report([{ target: face, isIntersecting: false }])
    move(5000)
    report([{ target: face, isIntersecting: true }])
    run(400)
    expect(look.mock.lastCall?.[0]).toBeCloseTo(MAX_X, 1)
    stop()
  })
})
