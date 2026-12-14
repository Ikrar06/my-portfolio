// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { watchGround } from '@/lib/motion/ground-under'

describe('the ground under a part that stays put while the page moves', () => {
  const made: Array<{ margin?: string; report: (entries: Array<{ target: Element; isIntersecting: boolean }>) => void; seen: Element[]; stopped: boolean }> = []

  beforeEach(() => {
    made.length = 0
    document.body.innerHTML = '<div id="a" data-ground="page"></div><div id="b" data-ground="signal"></div><nav><a data-ground="page" data-overlay></a></nav>'
    vi.stubGlobal('innerHeight', 800)
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        own: (typeof made)[number]
        constructor(report: (typeof made)[number]['report'], options: { rootMargin?: string }) {
          this.own = { margin: options.rootMargin, report, seen: [], stopped: false }
          made.push(this.own)
        }
        observe(el: Element) {
          this.own.seen.push(el)
        }
        disconnect() {
          this.own.stopped = true
        }
      },
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  const marker = () => {
    const el = document.querySelector('a') as HTMLElement
    el.getBoundingClientRect = () => ({ top: 280, height: 40 }) as DOMRect
    return el
  }

  it('watches one line through its middle, and only the blocks of the page', () => {
    watchGround(marker(), () => {})()
    expect(made[0].margin).toBe('-300px 0px -499px 0px')
    expect(made[0].seen.map((el) => el.id)).toEqual(['a', 'b'])
  })

  it('names the ground, the upper one where two overlap', () => {
    const grounds: string[] = []
    const stop = watchGround(marker(), (ground) => grounds.push(ground))
    const [a, b] = made[0].seen
    made[0].report([{ target: a, isIntersecting: true }])
    made[0].report([{ target: b, isIntersecting: true }])
    made[0].report([{ target: b, isIntersecting: false }])
    expect(grounds).toEqual(['page', 'signal', 'page'])
    stop()
  })

  it('measures again when the window changes size, and stops when asked', () => {
    const stop = watchGround(marker(), () => {})
    window.dispatchEvent(new Event('resize'))
    expect(made).toHaveLength(2)
    expect(made[0].stopped).toBe(true)
    stop()
    expect(made[1].stopped).toBe(true)
    window.dispatchEvent(new Event('resize'))
    expect(made).toHaveLength(2)
  })
})
