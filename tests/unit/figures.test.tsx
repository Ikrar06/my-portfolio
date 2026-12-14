// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import en from '@/messages/en.json'
import { ComplaintGraphFigure, COMPLAINTS } from '@/components/figure/complaint-graph-figure'
import { GrowthFigure } from '@/components/figure/growth-figure'
import { PipelineFigure } from '@/components/figure/pipeline-figure'
import { SharedCoreFigure } from '@/components/figure/shared-core-figure'
import { ENTRANCE_MS } from '@/components/figure/played-figure'

const wrap = (node: React.ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      {node}
    </NextIntlClientProvider>,
  )

const steps = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement | SVGElement>('[data-step]')].map((el) => Number(el.getAttribute('data-step')))

describe.each([
  ['PipelineFigure', <PipelineFigure key="p" number="FIG. 01" />, en.work.figures.pipeline.caption],
  ['SharedCoreFigure', <SharedCoreFigure key="s" number="FIG. 02" />, en.work.figures.sulo.caption],
  ['ComplaintGraphFigure', <ComplaintGraphFigure key="c" number="FIG. 03" />, en.work.figures.nyc.caption],
] as const)('%s', (_name, element, caption) => {
  it('is a figure with its number and caption', () => {
    const { container } = wrap(element)
    const figcaption = container.querySelector('figure > figcaption')
    expect(figcaption).toHaveTextContent(/FIG\. 0[123]/)
    expect(figcaption).toHaveTextContent(caption)
  })

  it('is drawn in code: no raster image', () => {
    const { container } = wrap(element)
    expect(container.querySelectorAll('img, picture, image')).toHaveLength(0)
  })

  it('is filled plainly: no pattern of dots, every line at least two units wide', () => {
    const { container } = wrap(element)
    expect(container.querySelectorAll('pattern, [fill^="url("]')).toHaveLength(0)
    for (const line of container.querySelectorAll('[stroke-width]')) expect(Number(line.getAttribute('stroke-width'))).toBeGreaterThanOrEqual(2)
  })

  it('has one accent in each drawing', () => {
    const { container } = wrap(element)
    const drawings = container.querySelectorAll('svg').length || 1
    expect(container.querySelectorAll('[data-accent]')).toHaveLength(drawings)
  })
})

describe.each([
  ['SharedCoreFigure', <SharedCoreFigure key="s" number="FIG. 02" />],
  ['ComplaintGraphFigure', <ComplaintGraphFigure key="c" number="FIG. 03" />],
] as const)('%s', (_name, element) => {
  it('draws itself in a sequence: several beats, starting at once, each part arriving in a known way', () => {
    const { container } = wrap(element)
    const found = [...new Set(steps(container))].sort((a, b) => a - b)
    expect(found.length).toBeGreaterThanOrEqual(3)
    expect(found[0]).toBeLessThanOrEqual(1)
    for (const part of container.querySelectorAll('[data-step]')) {
      expect(['pop', 'mark', 'line', 'grow', 'wipe', 'fall']).toContain(part.getAttribute('data-draw'))
      // A drawn line is measured as one unit long, which is what lets one dash draw it.
      if (part.getAttribute('data-draw') === 'line') expect(part.getAttribute('pathLength') ?? part.getAttribute('pathlength')).toBe('1')
    }
  })

  it('has finished drawing itself before it is marked complete', () => {
    const { container } = wrap(element)
    // The last beat, at 80ms a beat, plus the longest way of arriving.
    expect(Math.max(...steps(container)) * 80 + 820).toBeLessThan(ENTRANCE_MS)
  })

  it('carries each step number as the CSS variable the animation reads', () => {
    const { container } = wrap(element)
    for (const el of container.querySelectorAll<HTMLElement>('[data-step]')) {
      expect(el.style.getPropertyValue('--step')).toBe(el.getAttribute('data-step'))
    }
  })
})

describe('PipelineFigure', () => {
  it('has one dot, which stands at the answer and runs there from the question', () => {
    const { container } = wrap(<PipelineFigure number="FIG. 01" />)
    const dots = container.querySelectorAll('[data-run]')
    expect(dots).toHaveLength(1)
    expect(dots[0].closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('lists the six layers in order between the question and the answer', () => {
    wrap(<PipelineFigure number="FIG. 01" />)
    const items = within(screen.getByRole('list', { name: en.work.figures.pipeline.label })).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(en.work.figures.pipeline.steps.map((s, i) => `${i + 1}${s}`))
    expect(screen.getByText(en.work.figures.pipeline.question)).toBeInTheDocument()
    expect(screen.getByText(en.work.figures.pipeline.answer)).toBeInTheDocument()
  })
})

const LAYOUTS = ['wide', 'narrow'] as const
const drawing = (container: HTMLElement, layout: (typeof LAYOUTS)[number]) =>
  container.querySelector(`svg[data-layout="${layout}"]`) as SVGSVGElement

/** Where a path of M, H and V commands ends. */
function endOf(path: string): { x: number; y: number } {
  return [...path.matchAll(/([MHV])\s*(-?[\d.]+)(?:[\s,]+(-?[\d.]+))?/g)].reduce(
    (point, [, command, first, second]) =>
      command === 'M' ? { x: Number(first), y: Number(second) } : command === 'H' ? { ...point, x: Number(first) } : { ...point, y: Number(first) },
    { x: 0, y: 0 },
  )
}

describe.each([
  ['SharedCoreFigure', <SharedCoreFigure key="s" number="FIG. 02" />, en.work.figures.sulo.alt],
  ['ComplaintGraphFigure', <ComplaintGraphFigure key="c" number="FIG. 03" />, en.work.figures.nyc.alt],
  ['GrowthFigure', <GrowthFigure key="g" number="FIG. 04" />, en.leadership.figure.alt],
] as const)('%s drawings', (_name, element, alt) => {
  it('has a wide drawing and a narrow one, each described in the same words', () => {
    const { container } = wrap(element)
    for (const layout of LAYOUTS) {
      expect(drawing(container, layout)).toHaveAttribute('role', 'img')
      expect(drawing(container, layout)).toHaveAttribute('aria-label', alt)
    }
  })

  it('draws both at one unit per pixel, the narrow one small enough for a 360px phone', () => {
    const { container } = wrap(element)
    for (const layout of LAYOUTS) {
      const svg = drawing(container, layout)
      const [, , width, height] = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number)
      expect(Number(svg.getAttribute('width'))).toBe(width)
      expect(Number(svg.getAttribute('height'))).toBe(height)
    }
    expect(Number(drawing(container, 'wide').getAttribute('width'))).toBe(576)
    expect(Number(drawing(container, 'narrow').getAttribute('width'))).toBeLessThanOrEqual(304)
  })

  it('shows only one of the two at a time', () => {
    const { container } = wrap(element)
    expect(drawing(container, 'wide').getAttribute('class')).toMatch(/\bhidden\b.*:block\b/)
    expect(drawing(container, 'narrow').getAttribute('class')).toMatch(/:hidden\b/)
  })

  it('gives each drawing its own pattern names', () => {
    const { container } = wrap(element)
    const ids = [...container.querySelectorAll('pattern')].map((pattern) => pattern.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('SharedCoreFigure', () => {
  it.each(LAYOUTS)('names the core and the three apps in the %s drawing', (layout) => {
    const { container } = wrap(<SharedCoreFigure number="FIG. 02" />)
    expect(drawing(container, layout)).toHaveTextContent(en.work.figures.sulo.core)
    for (const app of en.work.figures.sulo.apps) expect(drawing(container, layout)).toHaveTextContent(app)
  })

  it.each(LAYOUTS)('reaches every app through its top or left edge in the %s drawing, never from underneath', (layout) => {
    const { container } = wrap(<SharedCoreFigure number="FIG. 02" />)
    const svg = drawing(container, layout)
    const connectors = [...svg.querySelectorAll('[data-connector]')]
    expect(connectors.map((connector) => connector.getAttribute('data-connector'))).toEqual(['extension', 'android', 'iphone'])
    for (const connector of connectors) {
      const device = svg.querySelector(`[data-device="${connector.getAttribute('data-connector')}"]`) as SVGRectElement
      const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((name) => Number(device.getAttribute(name)))
      const end = endOf(connector.getAttribute('d') ?? '')
      const onTop = end.y === y && end.x > x && end.x < x + width
      const onLeft = end.x === x && end.y > y && end.y < y + height
      expect(onTop || onLeft, `${connector.getAttribute('data-connector')} ends at ${end.x},${end.y}`).toBe(true)
    }
  })

  it('keeps three rows of content wide enough to see in every app, on the narrow drawing too', () => {
    const { container } = wrap(<SharedCoreFigure number="FIG. 02" />)
    for (const layout of LAYOUTS) {
      const rows = [...drawing(container, layout).querySelectorAll('[data-row]')]
      expect(rows).toHaveLength(9)
      for (const row of rows) expect(Number(row.getAttribute('width'))).toBeGreaterThanOrEqual(8)
    }
  })
})

describe('ComplaintGraphFigure', () => {
  it('names the six complaint types from the study', () => {
    expect(COMPLAINTS).toEqual(['Heat/Hot Water', 'Unsanitary Condition', 'Plumbing', 'Paint/Plaster', 'Water Leak', 'Door/Window'])
    const { container } = wrap(<ComplaintGraphFigure number="FIG. 03" />)
    for (const layout of LAYOUTS) for (const complaint of COMPLAINTS) expect(drawing(container, layout)).toHaveTextContent(complaint)
  })

  it('numbers the nodes on the narrow drawing and keys the numbers to the names below it', () => {
    const { container } = wrap(<ComplaintGraphFigure number="FIG. 03" />)
    const narrow = drawing(container, 'narrow')
    expect([...narrow.querySelectorAll('[data-node-number]')].map((node) => node.textContent)).toEqual(['1', '2', '3', '4', '5', '6'])
    expect([...narrow.querySelectorAll('[data-legend]')].map((line) => line.textContent)).toEqual(COMPLAINTS.map((name, index) => `${index + 1} ${name}`))
  })

  it.each(LAYOUTS)('joins every pair once in the %s drawing: fifteen links', (layout) => {
    const { container } = wrap(<ComplaintGraphFigure number="FIG. 03" />)
    expect(drawing(container, layout).querySelectorAll('[data-link]')).toHaveLength(15)
  })

  it.each(LAYOUTS)('marks exactly one link as the strongest in the %s drawing and labels it with its lift', (layout) => {
    const { container } = wrap(<ComplaintGraphFigure number="FIG. 03" />)
    const strongest = drawing(container, layout).querySelectorAll('[data-link="strongest"]')
    expect(strongest).toHaveLength(1)
    expect(strongest[0].getAttribute('data-pair')).toBe('Paint/Plaster|Door/Window')
    expect(drawing(container, layout)).toHaveTextContent(en.work.figures.nyc.strongest)
  })
})
