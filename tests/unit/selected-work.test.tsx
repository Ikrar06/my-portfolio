// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import { SelectedWork } from '@/components/landing/selected-work'
import type { WorkEntry } from '@/data/work'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
}))

const entry = (slug: string, extra: Partial<WorkEntry> = {}): WorkEntry => ({
  slug,
  href: `/project/${slug}`,
  year: 2026,
  name: `Name of ${slug}`,
  kind: `Kind of ${slug}`,
  fact: `Fact about ${slug}.`,
  ...extra,
})

const featured = ['pokja-ai-rag-assistant', 'sulo', 'nyc-311-data-mining'].map((slug) =>
  entry(slug, { blurb: `Blurb for ${slug}.` }),
)
const listed = ['a', 'b', 'c', 'd', 'e', 'f'].map((slug) => entry(slug))

function renderWork() {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <SelectedWork featured={featured} listed={listed} total={16} />
    </NextIntlClientProvider>,
  )
  return screen.getByRole('region', { name: en.work.title })
}

describe('SelectedWork', () => {
  it('is a section named by its heading, with the id the nav links to', () => {
    const section = renderWork()
    expect(section).toHaveAttribute('id', 'work')
    expect(within(section).getByRole('heading', { level: 2, name: en.work.title })).toBeInTheDocument()
  })

  it('shows three featured projects, each headed by a link to its case study', () => {
    const section = renderWork()
    const articles = within(section).getAllByRole('article')
    expect(articles).toHaveLength(3)
    articles.forEach((article, index) => {
      const heading = within(article).getByRole('heading', { level: 3 })
      expect(within(heading).getByRole('link')).toHaveAttribute('href', featured[index].href)
      expect(article).toHaveTextContent(featured[index].fact)
      expect(article).toHaveTextContent(featured[index].blurb ?? '')
    })
  })

  it('sets the first project apart as the lead: framed, with its facts in ruled cells and its way in as the primary action', () => {
    const lead = entry('pokja-ai-rag-assistant', {
      blurb: 'Blurb for the lead.',
      sheet: [
        { id: 'for', label: 'For', value: 'Universitas Hasanuddin' },
        { id: 'unit', label: 'Built at', value: 'Pokja AI, LTDKA', href: 'https://ltdka.unhas.ac.id' },
        { id: 'status', label: 'Status', value: 'In development' },
      ],
    })
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <SelectedWork featured={[lead, ...featured.slice(1)]} listed={listed} total={16} />
      </NextIntlClientProvider>,
    )
    const articles = [...document.querySelectorAll('#work article')]
    expect(articles.filter((article) => article.hasAttribute('data-lead'))).toEqual([articles[0]])
    const cells = within(articles[0] as HTMLElement).getByRole('group', { name: en.work.leadFacts })
    expect(cells).toHaveTextContent('Universitas Hasanuddin')
    expect(cells).toHaveTextContent('In development')
    // A cell that can be checked is a link to the institution's own site, in a new tab.
    const institute = within(cells).getByRole('link', { name: 'Pokja AI, LTDKA' })
    expect(institute).toHaveAttribute('href', 'https://ltdka.unhas.ac.id')
    expect(institute).toHaveAttribute('target', '_blank')
    expect(institute).toHaveAttribute('rel', 'noopener noreferrer')
    // It reads as a link: in the link colour, underlined, with the arrow that leads out.
    expect(institute.className).toContain('text-accent-ink')
    expect(institute.querySelector('svg')).not.toBeNull()
    const way = within(articles[0] as HTMLElement).getByRole('link', { name: new RegExp(en.work.readCaseStudy) })
    expect(way).toHaveAttribute('data-variant', 'primary')
    expect(way).toHaveAttribute('href', lead.href)
    // Still one heading that names it, and still its drawn figure.
    expect(within(articles[0] as HTMLElement).getAllByRole('heading', { level: 3 })).toHaveLength(1)
    expect(articles[0].querySelector('figure')).not.toBeNull()
  })

  it('puts nothing above a featured heading in its text column', () => {
    const section = renderWork()
    for (const article of within(section).getAllByRole('article')) {
      const heading = within(article).getByRole('heading', { level: 3 })
      expect(heading.previousElementSibling).toBeNull()
    }
  })

  it('numbers the three figures', () => {
    const section = renderWork()
    for (const number of ['FIG. 01', 'FIG. 02', 'FIG. 03']) {
      expect(within(section).getByText(number)).toBeInTheDocument()
    }
  })

  it('leads each listed row with its small drawing, which adds no words for a screen reader', () => {
    const real = ['smartfarm-tonasa', 'chatbot-pustu'].map((slug) => entry(slug))
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <SelectedWork featured={featured} listed={real} total={16} />
      </NextIntlClientProvider>,
    )
    for (const work of real) {
      const glyph = document.querySelector(`a[href="${work.href}"] svg[data-glyph="${work.slug}"]`)
      expect(glyph).not.toBeNull()
      expect(glyph).toHaveAttribute('aria-hidden', 'true')
    }
  })

  it('draws every figure in code: the section has no raster image', () => {
    const section = renderWork()
    expect(section.querySelectorAll('img, picture')).toHaveLength(0)
    expect(section.querySelectorAll('figure')).toHaveLength(3)
  })

  it('lets hovering anywhere in an entry play its figure', () => {
    const section = renderWork()
    for (const article of within(section).getAllByRole('article')) {
      expect(article).toHaveAttribute('data-figure-scope')
      expect(article.querySelector('[data-step]')).not.toBeNull()
    }
  })

  it('draws the first figure instead of showing a screenshot that does not exist', () => {
    const section = renderWork()
    const first = within(section).getAllByRole('article')[0]
    expect(first.querySelectorAll('img')).toHaveLength(0)
    const steps = within(within(first).getByRole('list', { name: en.work.figures.pipeline.label })).getAllByRole('listitem')
    expect(steps.map((step) => step.textContent)).toEqual(en.work.figures.pipeline.steps.map((s, i) => `${i + 1}${s}`))
  })

  it('lists the others as rows that are links', () => {
    const section = renderWork()
    const rows = within(within(section).getByRole('list', { name: en.work.moreLabel })).getAllByRole('listitem')
    expect(rows).toHaveLength(6)
    rows.forEach((row, index) => {
      expect(within(row).getByRole('link')).toHaveAttribute('href', listed[index].href)
      expect(row).toHaveTextContent(listed[index].name)
      expect(row).toHaveTextContent(listed[index].fact)
      expect(row).toHaveTextContent('2026')
    })
  })

  it('links to the full index', () => {
    const section = renderWork()
    // It says how much more there is: the page is a selection.
    expect(within(section).getByRole('link', { name: 'See all 16 projects' })).toHaveAttribute('href', '/project')
  })
})
