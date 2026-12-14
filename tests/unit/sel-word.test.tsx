// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SelWord } from '@/components/brand/sel-word'
import { MotionProvider } from '@/components/motion/motion-provider'
import { leftBracketPath, rightBracketPath, SEL } from '@/lib/brand/sel-geometry'

const WORDS = ['AI', 'retrieval', 'NLP'] as const

function draw(turn: { index: number; phase: 'word' | 'eyes' }, paused = false) {
  const on = { onToggle: vi.fn(), onHold: vi.fn(), onReady: vi.fn() }
  const { container } = render(
    <MotionProvider>
      <SelWord words={WORDS} turn={{ ...turn, opening: false }} running={!paused} paused={paused} label="Pause" {...on} />
    </MotionProvider>,
  )
  return { root: container, button: screen.getByRole('button', { name: 'Pause' }), ...on }
}
const shown = (root: Element) => [...root.querySelectorAll('.sel-word-text')].map((el) => el.textContent)

describe('SelWord', () => {
  it('stands between the brackets of Sel, unchanged', () => {
    const halves = [...draw({ index: 0, phase: 'word' }).button.querySelectorAll('.sel-word-half')]
    expect(halves.map((svg) => svg.querySelector('path')?.getAttribute('d'))).toEqual([leftBracketPath, rightBracketPath])
    for (const svg of halves) expect(svg.getAttribute('viewBox')?.split(' ').slice(2)).toEqual([String(SEL.footLength), String(SEL.bbox.h)])
  })

  it.each([[0, 'AI'], [2, 'NLP']])('shows the word whose turn it is (%i), once the words are measured', async (index, text) => {
    const { root, onReady } = draw({ index, phase: 'word' })
    await waitFor(() => expect(shown(root)).toEqual([text]))
    expect(onReady).toHaveBeenCalled()
  })

  it('shows the eyes, and no word, when it is their turn', () => {
    const { root, button } = draw({ index: 1, phase: 'eyes' })
    expect(button).toHaveAttribute('data-turn', 'eyes')
    expect(shown(root)).toEqual([])
    expect(root.querySelectorAll('.sel-word-eyes rect')).toHaveLength(2)
  })

  it('keeps the room of every word from the start', () => {
    expect([...draw({ index: 0, phase: 'eyes' }).root.querySelectorAll('.sel-word-ruler > span')].map((el) => el.textContent)).toEqual([...WORDS])
  })

  it('is a button: pressed it toggles, and it tells when a mouse rests on it, not a finger', () => {
    const { button, onToggle, onHold } = draw({ index: 0, phase: 'eyes' })
    fireEvent.click(button)
    expect(onToggle).toHaveBeenCalledTimes(1)
    fireEvent.pointerEnter(button, { pointerType: 'mouse' })
    expect(onHold).toHaveBeenLastCalledWith('pointer', true)
    fireEvent.pointerLeave(button)
    expect(onHold).toHaveBeenLastCalledWith('pointer', false)
    onHold.mockClear()
    fireEvent.pointerEnter(button, { pointerType: 'touch' })
    expect(onHold).not.toHaveBeenCalled()
  })

  it('says that it is stopped', () => {
    expect(draw({ index: 0, phase: 'eyes' }, true).button).toHaveAttribute('data-paused', 'true')
  })
})
