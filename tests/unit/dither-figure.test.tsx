// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DitherFigure } from '@/components/figure/dither-figure'
import manifest from '@/lib/design/dither-manifest.json'

const ALT = 'Ikrar Gempur Tirani'

describe('DitherFigure', () => {
  it('names the subject once per theme, on the resting fine dither', () => {
    render(<DitherFigure name="portrait" alt={ALT} />)
    const named = screen.getAllByRole('img', { name: ALT })
    expect(named.map((img) => img.getAttribute('data-polarity')).sort()).toEqual(['ink', 'lit'])
    expect(named.every((img) => img.getAttribute('data-layer') === 'fine')).toBe(true)
  })

  it('keeps the photograph out of the accessibility tree', () => {
    const { container } = render(<DitherFigure name="portrait" alt={ALT} />)
    const photo = container.querySelector('[data-layer="photo"]')
    expect(photo).toHaveAttribute('alt', '')
    expect(photo).toHaveAttribute('aria-hidden', 'true')
  })

  it('has no coarse layer unless it makes an entrance', () => {
    const { container } = render(<DitherFigure name="portrait" alt={ALT} />)
    expect(container.querySelector('[data-layer="coarse"]')).toBeNull()
    expect(container.querySelector('[data-dither-stack]')).not.toHaveAttribute('data-enter')
  })

  it('adds a silent coarse layer per theme for the entrance', () => {
    const { container } = render(<DitherFigure name="portrait" alt={ALT} enter />)
    const coarse = [...container.querySelectorAll('[data-layer="coarse"]')]
    expect(coarse).toHaveLength(2)
    for (const img of coarse) {
      expect(img).toHaveAttribute('alt', '')
      expect(img).toHaveAttribute('aria-hidden', 'true')
    }
    expect(container.querySelector('[data-dither-stack]')).toHaveAttribute('data-enter')
  })

  it('shows the figure number and caption in a figcaption', () => {
    const { container } = render(<DitherFigure name="portrait" alt={ALT} number="FIG. 00" caption="Makassar, 2026" />)
    const caption = container.querySelector('figure > figcaption')
    expect(caption).toHaveTextContent('FIG. 00')
    expect(caption).toHaveTextContent('Makassar, 2026')
  })

  it('has no figcaption when there is nothing to say', () => {
    const { container } = render(<DitherFigure name="portrait" alt={ALT} />)
    expect(container.querySelector('figcaption')).toBeNull()
  })

  it('leaves out the photograph when it should not resolve', () => {
    const { container } = render(<DitherFigure name="portrait" alt={ALT} resolve={false} />)
    expect(container.querySelector('[data-layer="photo"]')).toBeNull()
    expect(container.querySelector('figure')).not.toHaveAttribute('data-resolve')
  })

  it('sizes its box from the fine bitmap so pixels stay whole', () => {
    const { container } = render(<DitherFigure name="portrait" alt={ALT} />)
    const stack = container.querySelector<HTMLElement>('[data-dither-stack]')
    expect(stack?.style.getPropertyValue('--dither-w')).toBe(String(manifest.portrait.fine.width))
    expect(stack?.style.getPropertyValue('--dither-h')).toBe(String(manifest.portrait.fine.height))
  })

  it('refuses a name that was never rendered', () => {
    expect(() => render(<DitherFigure name="nope" alt="x" />)).toThrow('Unknown dither "nope"')
  })
})
