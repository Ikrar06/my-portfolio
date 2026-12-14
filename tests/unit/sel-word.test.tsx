// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SelWord } from '@/components/brand/sel-word'
import { MotionProvider } from '@/components/motion/motion-provider'
import { leftBracketPath, rightBracketPath, SEL } from '@/lib/brand/sel-geometry'

const WORDS = ['AI', 'retrieval', 'NLP'] as const
const draw = (turn: { index: number; phase: 'word' | 'eyes' }, onMeasure?: (em: number) => void) =>
  render(<MotionProvider><SelWord words={WORDS} turn={turn} onMeasure={onMeasure} /></MotionProvider>).container
const shown = (root: Element) => [...root.querySelectorAll('.sel-word-text')].map((el) => el.textContent)

describe('SelWord', () => {
  afterEach(() => vi.restoreAllMocks())

  it('stands between the brackets of Sel, unchanged', () => {
    const halves = [...draw({ index: 0, phase: 'word' }).querySelectorAll('.sel-word-half')]
    expect(halves.map((svg) => svg.querySelector('path')?.getAttribute('d'))).toEqual([leftBracketPath, rightBracketPath])
    for (const svg of halves) expect(svg.getAttribute('viewBox')?.split(' ').slice(2)).toEqual([String(SEL.footLength), String(SEL.bbox.h)])
  })

  it('shows the word whose turn it is, and the eyes when it is theirs', () => {
    expect(shown(draw({ index: 0, phase: 'word' }))).toEqual(['AI'])
    expect(shown(draw({ index: 2, phase: 'word' }))).toEqual(['NLP'])
    const eyes = draw({ index: 1, phase: 'eyes' })
    expect(shown(eyes)).toEqual([])
    expect(eyes.querySelectorAll('.sel-word-eyes rect')).toHaveLength(2)
  })

  it('tells how wide its widest word makes it, in em', async () => {
    // Ten pixels to a letter, in text of ten pixels.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const width = this.classList.contains('sel-word-half') ? 4 : this.classList.contains('sel-word-gap') ? 30 : (this.textContent ?? '').length * 10
      return { width } as DOMRect
    })
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ fontSize: '10px' } as CSSStyleDeclaration)
    const told = vi.fn()
    draw({ index: 0, phase: 'word' }, told)
    await vi.waitFor(() => expect(told).toHaveBeenCalledTimes(1))
    // Two brackets of 0.4em, a gap of 3em for two letters, and seven letters more.
    expect(told.mock.calls[0][0]).toBeCloseTo(0.8 + 3 + 7)
  })
})
