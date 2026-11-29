// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { Hero } from '@/components/landing/hero'
import { CV_PATH, getFacts } from '@/data/profile'

function renderHero(locale: 'en' | 'id' = 'en') {
  const messages = locale === 'en' ? en : id
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <Hero />
    </NextIntlClientProvider>,
  )
}

describe('Hero', () => {
  it('states what he does in the one top-level heading', () => {
    renderHero()
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading).toHaveTextContent(en.hero.statementLead)
    expect(heading).toHaveTextContent(en.hero.statementRest)
    expect(heading).toHaveTextContent('Ikrar Gempur Tirani')
    expect(screen.getAllByRole('heading')).toHaveLength(1)
  })

  it('has no label above the heading', () => {
    const { container } = renderHero()
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.previousElementSibling).toBeNull()
    expect(container.querySelector('section')?.firstElementChild?.contains(heading)).toBe(true)
  })

  it('offers the work and the CV', () => {
    renderHero()
    expect(screen.getByRole('link', { name: en.hero.viewWork })).toHaveAttribute('href', '#work')
    const cv = screen.getByRole('link', { name: en.hero.viewCv })
    expect(cv).toHaveAttribute('href', CV_PATH)
    expect(cv).toHaveAttribute('target', '_blank')
    expect(cv).toHaveAttribute('rel', 'noopener noreferrer')
    expect(cv).not.toHaveAttribute('download')
  })

  it('makes viewing the work the primary action', () => {
    renderHero()
    expect(screen.getByRole('link', { name: en.hero.viewWork })).toHaveAttribute('data-variant', 'primary')
    expect(screen.getByRole('link', { name: en.hero.viewCv })).toHaveAttribute('data-variant', 'secondary')
  })

  it('lays the five facts out as a description list', () => {
    const { container } = renderHero()
    const list = container.querySelector('dl')
    expect(list).not.toBeNull()
    const facts = getFacts('en')
    expect(list?.querySelectorAll('dt')).toHaveLength(5)
    expect(list?.querySelectorAll('dd')).toHaveLength(5)
    for (const fact of facts) {
      expect(within(list as HTMLElement).getByText(fact.label)).toBeInTheDocument()
      expect(within(list as HTMLElement).getByText(fact.value)).toBeInTheDocument()
    }
  })

  it('shows the system taken apart, naming all six layers in order', () => {
    renderHero()
    const layers = within(screen.getByRole('list', { name: en.hero.layersLabel })).getAllByRole('listitem')
    expect(layers).toHaveLength(6)
    const names = ['product', 'serving', 'evaluation', 'model', 'training', 'data'] as const
    names.forEach((key, index) => {
      expect(layers[index]).toHaveTextContent(en.hero.layers[key].name)
      expect(layers[index]).toHaveTextContent(en.hero.layers[key].detail)
    })
  })

  it('does not pin him to one field in the statement', () => {
    renderHero()
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toMatch(/\b(NLP|RAG|retrieval)\b/i)
  })

  it('shows the general machine-learning lifecycle, not one kind of system', () => {
    renderHero()
    const list = screen.getByRole('list', { name: en.hero.layersLabel })
    expect(list.textContent).not.toMatch(/retrieval|RAG|Qdrant|rerank|Llama Guard/i)
  })

  it('lets a keyboard reach the figure and describes it', () => {
    renderHero()
    const figure = screen.getByRole('group', { name: en.hero.figureLabel })
    expect(figure).toHaveAttribute('tabindex', '0')
  })

  it('shows no photograph of the owner', () => {
    const { container } = renderHero()
    expect(container.querySelectorAll('img')).toHaveLength(0)
  })

  it('speaks Indonesian when the page does', () => {
    renderHero('id')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(id.hero.statementLead)
    expect(screen.getByRole('link', { name: id.hero.viewWork })).toBeInTheDocument()
    expect(screen.getByText(getFacts('id')[1].label)).toBeInTheDocument()
  })

  describe('entrance', () => {
    const plot = (element: Element | null) => (element?.hasAttribute('data-plot') ? Number(element.getAttribute('data-plot')) : null)

    it('never holds back the first line of the statement', () => {
      const { container } = renderHero()
      const [lead, rest] = [...container.querySelectorAll('h1 > span.block')]
      expect(plot(lead)).toBeNull()
      expect(plot(container.querySelector('h1'))).toBeNull()
      expect(plot(rest)).toBe(1)
    })

    it('plots the title block cell by cell, left to right, after the actions', () => {
      const { container } = renderHero()
      const cells = [...container.querySelectorAll('[data-fact]')].map(plot) as number[]
      expect(cells).toHaveLength(5)
      expect(cells).toEqual([...cells].sort((a, b) => a - b))
      expect(new Set(cells).size).toBe(5)
      const actions = plot(container.querySelector('a[data-variant="primary"]')?.parentElement ?? null) as number
      expect(Math.min(...cells)).toBeGreaterThan(actions)
    })

    it('stacks the system from the data up', () => {
      const { container } = renderHero()
      const order = ['data', 'training', 'model', 'evaluation', 'serving', 'product'].map((layer) => plot(container.querySelector(`[data-plate="${layer}"]`)) as number)
      expect(order).toEqual([...order].sort((a, b) => a - b))
      expect(new Set(order).size).toBe(6)
    })

    it('is over within nine beats and carries each beat as the variable the animation reads', () => {
      const { container } = renderHero()
      const parts = [...container.querySelectorAll<HTMLElement | SVGElement>('[data-plot]')]
      expect(parts.length).toBeGreaterThanOrEqual(14)
      for (const part of parts) {
        expect(Number(part.getAttribute('data-plot'))).toBeLessThanOrEqual(8)
        expect(part.style.getPropertyValue('--plot')).toBe(part.getAttribute('data-plot'))
      }
    })
  })
})
