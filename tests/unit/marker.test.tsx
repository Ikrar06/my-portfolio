// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Marker } from '@/components/sheet/marker'

const cells = (kind: 'problem' | 'done') => {
  const { container } = render(<Marker kind={kind} />)
  return [...container.querySelectorAll<SVGRectElement>('rect')]
}

describe('Marker', () => {
  it('is decoration: the words beside it carry the meaning', () => {
    const { container } = render(<Marker kind="problem" />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('numbers the cells of the check in the order a hand would draw it, so it can be drawn cell by cell', () => {
    const drawn = cells('done')
    expect(drawn.map((cell) => cell.style.getPropertyValue('--cell'))).toEqual(['0', '1', '2', '3', '4'])
    const xs = drawn.map((cell) => Number(cell.getAttribute('x')))
    expect(xs).toEqual([...xs].sort((a, b) => a - b))
  })

  it('shows a problem all at once', () => {
    for (const cell of cells('problem')) expect(cell.style.getPropertyValue('--cell')).toBe('')
  })
})
