// @vitest-environment jsdom
import fs from 'node:fs'
import path from 'node:path'
import { act, render } from '@testing-library/react'
import { spring } from 'motion'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Lockup } from '@/components/brand/lockup'
import { Sel } from '@/components/brand/sel'
import { Wordmark } from '@/components/brand/wordmark'
import { MotionProvider } from '@/components/motion/motion-provider'
import { LOCKUP, SEL, WORDMARK } from '@/lib/brand/sel-geometry'
import { selTiming, spring as motionSpring } from '@/lib/motion/tokens'


type Shape = Record<string, string>
const GEOMETRY = ['d', 'x', 'y', 'width', 'height', 'rx', 'cx', 'cy', 'r', 'points', 'stroke-width', 'stroke-linejoin', 'stroke-linecap', 'transform']

/** Every drawn shape of an SVG, as geometry only. */
function shapes(svg: Element): Shape[] {
  return [...svg.querySelectorAll('*')]
    .filter((el) => ['path', 'rect', 'circle', 'polygon'].includes(el.tagName) && !el.closest('defs'))
    .map((el) => Object.fromEntries(GEOMETRY.filter((a) => el.hasAttribute(a)).map((a) => [a, el.getAttribute(a) as string])))
}

const asset = (name: string) =>
  new DOMParser().parseFromString(fs.readFileSync(path.join(process.cwd(), 'public/brand', name), 'utf8'), 'image/svg+xml').documentElement

const draw = (node: React.ReactNode) => render(<MotionProvider>{node}</MotionProvider>).container
const svgOf = (node: React.ReactNode) => draw(node).querySelector('svg') as SVGSVGElement

describe('Sel', () => {
  it('at rest is the brand file, shape for shape', () => {
    const svg = svgOf(<Sel size={64} />)
    expect(svg.getAttribute('viewBox')).toBe(asset('sel-mark.svg').getAttribute('viewBox'))
    expect(shapes(svg)).toEqual(shapes(asset('sel-mark.svg')))
  })

  it('keeps 5 to 4 at any size', () => {
    const svg = svgOf(<Sel size={128} />)
    expect(Number(svg.getAttribute('width')) / Number(svg.getAttribute('height'))).toBe(SEL.bbox.w / SEL.bbox.h)
  })

  it('while running shows the star of the thinking pose between the same brackets', () => {
    expect(shapes(svgOf(<Sel size={64} content="running" />))).toEqual(shapes(asset('poses/sel-berpikir.svg')))
  })

  it('shows a number between brackets that have not moved', () => {
    const svg = svgOf(<Sel size={64} content={4} />)
    expect(svg.textContent).toBe('4')
    expect(shapes(svg)).toEqual(shapes(asset('sel-mark.svg')).slice(0, 2))
  })

  it.each([1, 12, 100])('keeps the number %i clear of the brackets', (value) => {
    const text = svgOf(<Sel size={64} content={value} />).querySelector('text') as SVGTextElement
    const inside = SEL.bbox.w - 2 * SEL.stroke
    // Every figure of Geist Mono is 0.6em wide.
    expect(String(value).length * 0.6 * parseFloat(text.style.fontSize)).toBeLessThan(inside)
  })

  it.each(['signal', 'ink', 'paper'] as const)('takes its bracket colour from the %s token', (tone) => {
    expect(svgOf(<Sel size={64} tone={tone} />).style.getPropertyValue('--mark-bracket')).toBe(`var(--${tone})`)
  })

  it('is decoration unless it is given a name', () => {
    expect(svgOf(<Sel size={64} />)).toHaveAttribute('aria-hidden', 'true')
    const named = svgOf(<Sel size={64} label="Sel" />)
    expect(named).toHaveAttribute('role', 'img')
    expect(named).toHaveAccessibleName('Sel')
  })
})

describe('Sel, open', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'styles/brand.css'), 'utf8')

  it('is the open pose of the brand, its brackets carried apart by the stylesheet', () => {
    const svg = svgOf(<Sel size={64} pose="open" />)
    expect(svg).toHaveAttribute('data-pose', 'open')
    const offset = parseFloat(svg.style.getPropertyValue('--sel-open'))
    const carry = (d: string, by: number) => {
      const [x, y, outer, bottom, back] = (d.match(/[\d.]+/g) as string[]).map(Number)
      return `M${x + by} ${y}H${outer + by}V${bottom}H${back + by}`
    }
    const [left, right, ...eyes] = shapes(svg)
    expect([{ ...left, d: carry(left.d, -offset) }, { ...right, d: carry(right.d, offset) }, ...eyes]).toEqual(shapes(asset('poses/sel-terbuka.svg')))
    expect(css).toMatch(/\[data-pose='open'\] \.sel-bracket-left \{\s*transform: translateX\(calc\(-1 \* var\(--sel-open\)\)\);/)
    expect(css).toMatch(/\[data-pose='open'\] \.sel-bracket-right \{\s*transform: translateX\(var\(--sel-open\)\);/)
  })

  it('makes its entrance with the numbers the script uses for the same movements', () => {
    const token = (name: string) => css.match(new RegExp(`${name}: ([^;]+);`))?.[1]
    const generated = String(spring({ keyframes: [0, 1], visualDuration: motionSpring.playful.visualDuration, bounce: motionSpring.playful.bounce }))
    expect(`${token('--dur-spring')} ${token('--ease-spring')}`).toBe(generated)
    expect(token('--sel-blink')).toBe(`${selTiming.blink * 1000}ms`)
    expect(Number(css.match(/@keyframes sel-blink \{\s*50% \{\s*transform: scaleY\(([\d.]+)\)/)?.[1])).toBeCloseTo(SEL.eyeBlinkH / SEL.eye.h, 3)
  })

  it('carries its offset only when it needs one', () => {
    expect(svgOf(<Sel size={64} />).style.getPropertyValue('--sel-open')).toBe('')
    expect(svgOf(<Sel size={64} enters />).style.getPropertyValue('--sel-open')).toBe(`${SEL.openOffset}px`)
  })
})

describe('the idle blink', () => {
  let calm = false
  const blink = vi.fn()

  beforeEach(() => {
    calm = false
    blink.mockReset()
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: /reduce/.test(query) ? calm : true, media: query, addEventListener: () => {}, removeEventListener: () => {} }))
    vi.stubGlobal('IntersectionObserver', class {
      constructor(private report: (entries: { target: Element; isIntersecting: boolean }[]) => void) {}
      observe(target: Element) { this.report([{ target, isIntersecting: true }]) }
      unobserve() {}
      disconnect() {}
    })
    Element.prototype.animate = blink as never
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('comes within six seconds, and goes on', () => {
    draw(<Sel size={64} idleBlink />)
    act(() => void vi.advanceTimersByTime(6000))
    expect(blink).toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(12_000))
    expect(blink.mock.calls.length).toBeGreaterThanOrEqual(3)
  })

  it('never comes to someone who asked for less motion', () => {
    calm = true
    draw(<Sel size={64} idleBlink />)
    act(() => void vi.advanceTimersByTime(30_000))
    expect(blink).not.toHaveBeenCalled()
  })

  it('waits while the tab is hidden', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    draw(<Sel size={64} idleBlink />)
    act(() => void vi.advanceTimersByTime(30_000))
    expect(blink).not.toHaveBeenCalled()
    hidden.mockRestore()
  })

  it.each([[false, 'turns the eyes towards the pointer'], [true, 'leaves them alone for someone who asked for less motion']])('calm %s: %s', (less) => {
    calm = less
    const { container } = render(<MotionProvider><Sel size={64} followCursor /></MotionProvider>)
    act(() => {
      window.dispatchEvent(new MouseEvent('pointermove', { clientX: 900, clientY: 0 }))
      vi.advanceTimersByTime(500)
    })
    const gaze = container.querySelector('.sel-lids')?.parentElement as HTMLElement
    if (less) expect(gaze.style.transform).toBe('')
    else expect(gaze.style.transform).toMatch(/^translate\(3\.\d+px/)
  })

  it('stops with the component', () => {
    const { unmount } = render(<MotionProvider><Sel size={64} idleBlink /></MotionProvider>)
    unmount()
    vi.advanceTimersByTime(30_000)
    expect(blink).not.toHaveBeenCalled()
  })
})

describe('Wordmark and Lockup', () => {
  it('draws the wordmark file, shape for shape', () => {
    const svg = svgOf(<Wordmark size={42} />)
    expect(svg.getAttribute('viewBox')).toBe(asset('wordmark-ink.svg').getAttribute('viewBox'))
    expect(shapes(svg)).toEqual(shapes(asset('wordmark-ink.svg')))
    expect(Number(svg.getAttribute('height'))).toBe(42)
  })

  it.each(['horizontal', 'vertical'] as const)('draws the %s lockup file, shape for shape', (layout) => {
    const svg = svgOf(<Lockup layout={layout} size={84} />)
    const file = asset(`lockup-${layout}-ink.svg`)
    const box = (el: Element) => (el.getAttribute('viewBox') as string).split(' ').map(Number)
    // sel-geometry.ts rounds its measures to a hundredth, so the sums may differ by that much.
    box(file).forEach((value, i) => expect(box(svg)[i]).toBeCloseTo(value, 1))
    expect(shapes(svg)).toEqual(shapes(file))
    const numbers = (el: Element) => [...el.querySelectorAll('g[transform]')].map((g) => (g.getAttribute('transform') as string).match(/-?[\d.]+/g)?.map(Number))
    const [own, given] = [numbers(svg), numbers(file)]
    given.forEach((group, i) => group?.forEach((value, j) => expect(own[i]?.[j]).toBeCloseTo(value, 1)))
  })

  it('stands the mark on the baseline with strokes as thick as the letters', () => {
    expect(SEL.stroke * LOCKUP.markScale).toBeCloseTo(WORDMARK.S)
  })
})
