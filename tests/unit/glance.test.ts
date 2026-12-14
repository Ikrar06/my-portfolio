// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BLINK_AT, glanceFrames, looks, playGlance } from '@/lib/brand/glance'
import { selTiming } from '@/lib/motion/tokens'

describe('the looks of the eyes', () => {
  it('go left then right, and in the next turn up then down, as far as the token allows', () => {
    expect(selTiming.glance.reach).toEqual({ x: 12, y: 9 })
    expect(looks(0)).toEqual([{ x: -12, y: 0 }, { x: 12, y: 0 }])
    expect(looks(1)).toEqual([{ x: 0, y: -9 }, { x: 0, y: 9 }])
    expect(looks(2)).toEqual(looks(0))
  })

  it('rest 300 ms ahead, hold each look 350 ms, and are ahead again to blink before the turn is over', () => {
    const frames = glanceFrames(0)
    const at = (i: number) => Math.round((frames[i].offset as number) * selTiming.eyesHold * 1000)
    expect(frames.map((frame) => frame.transform)).toEqual(['0px', '0px', '-12px', '-12px', '12px', '12px', '0px', '0px'].map((x) => `translate(${x}, 0px)`))
    expect(at(1)).toBe(300)
    expect(at(3) - at(2)).toBe(350)
    expect(at(5) - at(4)).toBe(350)
    expect(BLINK_AT * 1000).toBeGreaterThan(at(6))
    expect(BLINK_AT + selTiming.blink).toBeLessThanOrEqual(selTiming.eyesHold)
    const offsets = frames.map((frame) => frame.offset as number)
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b))
  })
})

describe('playing them', () => {
  afterEach(() => vi.restoreAllMocks())

  const eyes = (playState: string, transform = 'none') => {
    const cancel = vi.fn()
    const animate = vi.fn<(...args: unknown[]) => unknown>(() => ({ playState, cancel }))
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ transform } as CSSStyleDeclaration)
    return { el: { animate } as unknown as SVGGElement, animate, cancel }
  }

  it('stopped half-way, they turn back ahead rather than jump', () => {
    const { el, animate, cancel } = eyes('running', 'matrix(1, 0, 0, 1, -4, 0)')
    playGlance(el, 0, 0.5)()
    expect(animate.mock.calls[0][1]).toEqual({ duration: 2000, delay: 500 })
    expect(cancel).toHaveBeenCalled()
    expect(animate.mock.calls[1][0]).toEqual([{ transform: 'matrix(1, 0, 0, 1, -4, 0)' }, { transform: 'none' }])
  })

  it('finished, they are left alone; and a browser that cannot play them is too', () => {
    const { el, animate } = eyes('finished')
    playGlance(el, 1, 0)()
    expect(animate).toHaveBeenCalledTimes(1)
    expect(() => playGlance({} as SVGGElement, 0, 0)()).not.toThrow()
  })
})
