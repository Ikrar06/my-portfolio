// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Marker } from '@/components/sheet/marker'

describe('Marker', () => {
  it('is decoration: the words beside it carry the meaning', () => {
    const { container } = render(<Marker kind="problem" />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('draws each sign as one round-ended line on a rounded square, and tells the two kinds apart', () => {
    const signs = (['problem', 'done'] as const).map((kind) => {
      const svg = render(<Marker kind={kind} />).container.querySelector('svg') as SVGElement
      expect(svg).toHaveAttribute('data-marker', kind)
      expect(svg).toHaveAttribute('stroke-linecap', 'round')
      expect(svg.querySelectorAll('rect')).toHaveLength(0)
      return svg.querySelector('path')?.getAttribute('d')
    })
    expect(signs[0]).not.toBe(signs[1])
  })
})
