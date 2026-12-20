// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import { SelectedWork } from '@/components/landing/selected-work'
import { getSelectedWork, type WorkEntry } from '@/data/work'
import { COPY as TABE } from '@/components/scene/tabe-copy'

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
  chips: [`kind of ${slug}`, 'Second chip'],
  fact: `Fact about ${slug}.`,
  ...extra,
})

const featured = ['pokja-ai-rag-assistant', 'sulo', 'tabe-lontara'].map((slug) =>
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

  const AWARD = { badge: '1st place, Makassar Hackathon', place: '1st place', event: 'Makassar Hackathon 2026', field: 'Chosen from ten finalists' }
  const renderWin = () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <SelectedWork
          featured={[entry('tabe-lontara', { award: AWARD, sheet: [{ id: 'track', label: 'Track', value: 'Public Services' }] })]}
          listed={[]}
          total={1}
        />
      </NextIntlClientProvider>,
    )
    return screen.getByRole('article')
  }

  it('shows a win as a badge of its own before the chips, with a small still cup a screen reader skips', () => {
    const article = renderWin()
    const badge = article.querySelector('[data-award]') as HTMLElement
    expect(badge).toHaveTextContent(/^1st place, Makassar Hackathon$/)
    expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(badge.compareDocumentPosition(article.querySelector('[data-chip]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('sets the win on a plaque: a drawn trophy, the place, the event, the field it was chosen from in words, and the other facts', () => {
    const article = renderWin()
    const plaque = article.querySelector('[data-award-plaque]') as HTMLElement
    expect(plaque).toHaveAttribute('data-reveal')
    expect(plaque).toHaveAttribute('data-ground', 'contrast')
    expect(plaque.querySelector('.award-trophy svg')).toHaveAttribute('aria-hidden', 'true')
    expect(within(plaque).getByText('1st place')).toBeInTheDocument()
    expect(within(plaque).getByText('Makassar Hackathon 2026')).toBeInTheDocument()
    // Said in words, not drawn as a row of marks: a row of dots reads as a slider, not as a field of finalists.
    expect(within(plaque).getByText('Chosen from ten finalists')).toBeInTheDocument()
    expect(plaque.querySelectorAll('[data-pip]')).toHaveLength(0)
    expect(plaque.querySelector(`dl[aria-label="${en.work.awardFacts}"]`)).not.toBeNull()
    expect(article.querySelectorAll(`dl[aria-label="${en.work.leadFacts}"]`)).toHaveLength(0)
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

  it('stands each card on its own ground: the opposite of the page, the brand orange, and a surface', () => {
    const section = renderWork()
    const grounds = within(section).getAllByRole('article').map((card) => card.querySelector('[data-ground]')?.getAttribute('data-ground'))
    expect(grounds).toEqual(['contrast', 'signal', 'surface'])
  })

  it('reads in order: the chips and the year, the name, the result, the description, the way in, then the picture', () => {
    const section = renderWork()
    within(section).getAllByRole('article').forEach((card, index) => {
      const work = featured[index]
      const parts = [
        within(card).getByText(work.chips[0]),
        within(card).getByText('2026'),
        within(card).getByRole('heading', { level: 3 }),
        within(card).getByText(work.fact),
        within(card).getByText(work.blurb ?? ''),
        within(card).getByRole('link', { name: new RegExp(en.work.readCaseStudy) }),
        card.querySelector('[data-visual]') as HTMLElement,
      ]
      parts.slice(1).forEach((part, at) => {
        expect(parts[at].compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING, `part ${at + 1} of ${work.slug}`).toBeTruthy()
      })
    })
  })

  it('sets each word on the kind of work in a chip of its own, which is no control', () => {
    const section = renderWork()
    const chips = [...section.querySelectorAll('[data-chip]')]
    expect(chips).toHaveLength(2 * (featured.length + listed.length))
    for (const chip of chips) expect(chip.matches('button, a, [tabindex], [role]')).toBe(false)
    expect(section.textContent).not.toContain('·')
  })

  it('sets the facts of the assistant in one grid, with the institute as a link that can be checked', () => {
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
    const lists = [...document.querySelectorAll(`dl[aria-label="${en.work.leadFacts}"]`)]
    expect(lists).toHaveLength(1)
    expect([...lists[0].querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['For', 'Built at', 'Status'])
    const institute = within(lists[0] as HTMLElement).getByRole('link', { name: 'Pokja AI, LTDKA' })
    expect(institute).toHaveAttribute('href', 'https://ltdka.unhas.ac.id')
    expect(institute).toHaveAttribute('target', '_blank')
    expect(institute).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it.each(['en', 'id'] as const)('keeps all six facts the assistant has, and all six of Sulo, each in its own card, in %s', async (locale) => {
    const work = await getSelectedWork(locale)
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <SelectedWork {...work} />
      </NextIntlClientProvider>,
    )
    const lists = [...document.querySelectorAll(`dl[aria-label="${en.work.leadFacts}"]`)]
    expect(lists).toHaveLength(2)
    for (const list of lists) expect(list.querySelectorAll('dt')).toHaveLength(6)
  })

  it('gives every card a scene: the assistant, Sulo ending in the mockup it already has, and Tabe Lontara ending in two real screens', () => {
    const section = renderWork()
    const [assistant, sulo, tabe] = within(section).getAllByRole('article')
    expect(assistant.querySelector('[data-scene="assistant"]')).not.toBeNull()
    expect(section.querySelector('figure')).toBeNull()
    expect(tabe.querySelector('[data-scene="tabe-lontara"]')).not.toBeNull()
    // Only the two screens are told to a screen reader; the drawing before them is not.
    const screens = within(tabe).getAllByRole('img')
    expect(screens.map((screen) => screen.getAttribute('alt'))).toEqual([...TABE.en.shots])
    expect(screens.map((screen) => decodeURIComponent(screen.getAttribute('src') ?? ''))).toEqual([expect.stringContaining('/images/tabe-lontara/warga-bicara.webp'), expect.stringContaining('/images/tabe-lontara/warga-terkirim.webp')])
    expect(sulo.querySelector('[data-scene="sulo"]')).not.toBeNull()
    const picture = within(sulo).getByRole('img')
    expect(decodeURIComponent(picture.getAttribute('src') ?? '')).toContain('/images/sulo/hero.png')
    expect(picture).toHaveAccessibleName(/Name of sulo/)
    // No picture stands in for a screenshot that was never made.
    expect(section.querySelectorAll('img')).toHaveLength(3)
  })

  it('gives the rows of the list no drawing but their arrow', () => {
    const section = renderWork()
    for (const row of within(within(section).getByRole('list', { name: en.work.moreLabel })).getAllByRole('listitem')) {
      expect([...row.querySelectorAll('svg')].map((svg) => svg.getAttribute('class'))).toEqual([expect.stringContaining('arrow-slide')])
    }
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
