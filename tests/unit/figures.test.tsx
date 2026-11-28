// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import en from '@/messages/en.json'
import { ComplaintGraphFigure, COMPLAINTS } from '@/components/figure/complaint-graph-figure'
import { PipelineFigure } from '@/components/figure/pipeline-figure'
import { SharedCoreFigure } from '@/components/figure/shared-core-figure'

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

  it('reveals its parts in numbered steps starting at 1 with no gaps', () => {
    const { container } = wrap(element)
    const found = [...new Set(steps(container))].sort((a, b) => a - b)
    expect(found.length).toBeGreaterThanOrEqual(3)
    expect(found).toEqual(found.map((_, i) => i + 1))
  })

  it('carries each step number as the CSS variable the animation reads', () => {
    const { container } = wrap(element)
    for (const el of container.querySelectorAll<HTMLElement>('[data-step]')) {
      expect(el.style.getPropertyValue('--step')).toBe(el.getAttribute('data-step'))
    }
  })
})

describe('PipelineFigure', () => {
  it('lists the six layers in order between the question and the answer', () => {
    wrap(<PipelineFigure number="FIG. 01" />)
    const items = within(screen.getByRole('list', { name: en.work.figures.pipeline.label })).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(en.work.figures.pipeline.steps.map((s, i) => `${i + 1}${s}`))
    expect(screen.getByText(en.work.figures.pipeline.question)).toBeInTheDocument()
    expect(screen.getByText(en.work.figures.pipeline.answer)).toBeInTheDocument()
  })
})

describe('SharedCoreFigure', () => {
  it('is one image described in words, naming the core and the three apps', () => {
    wrap(<SharedCoreFigure number="FIG. 02" />)
    const image = screen.getByRole('img', { name: en.work.figures.sulo.alt })
    expect(image).toHaveTextContent(en.work.figures.sulo.core)
    for (const app of en.work.figures.sulo.apps) expect(image).toHaveTextContent(app)
  })
})

describe('ComplaintGraphFigure', () => {
  it('names the six complaint types from the study', () => {
    expect(COMPLAINTS).toEqual(['Heat/Hot Water', 'Unsanitary Condition', 'Plumbing', 'Paint/Plaster', 'Water Leak', 'Door/Window'])
    wrap(<ComplaintGraphFigure number="FIG. 03" />)
    const image = screen.getByRole('img', { name: en.work.figures.nyc.alt })
    for (const complaint of COMPLAINTS) expect(image).toHaveTextContent(complaint)
  })

  it('joins every pair once: fifteen links', () => {
    const { container } = wrap(<ComplaintGraphFigure number="FIG. 03" />)
    expect(container.querySelectorAll('[data-link]')).toHaveLength(15)
  })

  it('marks exactly one link as the strongest and labels it with its lift', () => {
    const { container } = wrap(<ComplaintGraphFigure number="FIG. 03" />)
    const strongest = container.querySelectorAll('[data-link="strongest"]')
    expect(strongest).toHaveLength(1)
    expect(strongest[0].getAttribute('data-pair')).toBe('Paint/Plaster|Door/Window')
    expect(container).toHaveTextContent(en.work.figures.nyc.strongest)
  })
})
