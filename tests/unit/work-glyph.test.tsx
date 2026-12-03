// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GLYPH_HEIGHT, GLYPH_WIDTH, WorkGlyph, hasGlyph } from '@/components/figure/work-glyph'
import { LISTED } from '@/data/work'

describe('the small drawing beside each project of the indexed list', () => {
  it('exists for every listed project', () => {
    expect(LISTED.filter((slug) => !hasGlyph(slug))).toEqual([])
  })

  it.each([...LISTED])('%s is drawn on the common sheet, as decoration, with exactly one accent mark and no picture file', (slug) => {
    const { container } = render(<WorkGlyph slug={slug} />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('viewBox', `0 0 ${GLYPH_WIDTH} ${GLYPH_HEIGHT}`)
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg.querySelectorAll('[data-glyph-mark]')).toHaveLength(1)
    expect(svg.querySelectorAll('image, img')).toHaveLength(0)
    // Every fill it uses is one it defines.
    const defined = new Set([...svg.querySelectorAll('pattern')].map((pattern) => `url(#${pattern.id})`))
    for (const shape of svg.querySelectorAll('[fill^="url("]')) expect(defined.has(shape.getAttribute('fill')!)).toBe(true)
  })

  it('stays inside its sheet', () => {
    for (const slug of LISTED) {
      const { container } = render(<WorkGlyph slug={slug} />)
      for (const rect of container.querySelectorAll('svg > rect, svg > g rect')) {
        const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((name) => Number(rect.getAttribute(name)))
        expect(x >= 0 && y >= 0 && x + w <= GLYPH_WIDTH && y + h <= GLYPH_HEIGHT, `${slug}: rect at ${x},${y} ${w}x${h}`).toBe(true)
      }
    }
  })

  it('draws no two projects alike', () => {
    const drawings = LISTED.map((slug) => render(<WorkGlyph slug={slug} />).container.querySelector('svg')!.innerHTML.replaceAll(slug, ''))
    expect(new Set(drawings).size).toBe(LISTED.length)
  })

  it('draws nothing for a project it does not know', () => {
    expect(render(<WorkGlyph slug="not-a-project" />).container.querySelector('svg')).toBeNull()
  })
})
