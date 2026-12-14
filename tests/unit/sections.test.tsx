// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { About } from '@/components/landing/about'
import { Experience } from '@/components/landing/experience'
import { Leadership } from '@/components/landing/leadership'
import { getAbout } from '@/data/about'
import { getExperience } from '@/data/experience'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
}))

const wrap = (node: React.ReactNode, locale: 'en' | 'id' = 'en') =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : id}>
      {node}
    </NextIntlClientProvider>,
  )

describe('Experience', () => {
  const roles = getExperience('en').engineering

  it('is a section named by its heading', () => {
    wrap(<Experience roles={roles} />)
    const section = screen.getByRole('region', { name: en.experience.title })
    expect(section).toHaveAttribute('id', 'experience')
  })

  it('lists the roles in order, each with a heading, its organisation and its period', () => {
    wrap(<Experience roles={roles} />)
    const items = within(screen.getByRole('region', { name: en.experience.title })).getAllByRole('listitem')
    const top = items.filter((item) => item.querySelector('h3'))
    expect(top).toHaveLength(3)
    top.forEach((item, index) => {
      expect(within(item).getByRole('heading', { level: 3 })).toHaveTextContent(roles[index].title)
      expect(item).toHaveTextContent(roles[index].organisation)
      expect(item.querySelector('time')).not.toBeNull()
      expect(item).toHaveTextContent(roles[index].summary)
    })
  })

  it('marks the current role with the word for the present and a machine-readable start', () => {
    wrap(<Experience roles={roles} />)
    const first = screen.getAllByRole('heading', { level: 3 })[0].closest('li') as HTMLElement
    expect(first).toHaveTextContent('Feb 2026 – Present')
    expect(first.querySelector('time')).toHaveAttribute('datetime', '2026-02')
    expect(first).toHaveTextContent('DSITD until July 2026')
  })

  it('links each role to its case studies', () => {
    wrap(<Experience roles={roles} />)
    const links = within(screen.getByRole('region', { name: en.experience.title })).getAllByRole('link')
    const inside = links.filter((link) => !link.hasAttribute('target')).map((link) => link.getAttribute('href'))
    expect(inside).toEqual(roles.flatMap((role) => role.links.map((link) => link.href)))
  })

  it('links an organisation to where it can be checked, in a new tab, and only where there is such a place', () => {
    wrap(<Experience roles={roles} />)
    const out = within(screen.getByRole('region', { name: en.experience.title }))
      .getAllByRole('link')
      .filter((link) => link.getAttribute('target') === '_blank')
    expect(out.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(
      roles.filter((role) => role.organisationUrl).map((role) => [role.organisation, role.organisationUrl]),
    )
    expect(out.length).toBe(3)
    for (const link of out) expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('writes the period in Indonesian on the Indonesian page', () => {
    wrap(<Experience roles={getExperience('id').engineering} />, 'id')
    expect(screen.getByRole('region', { name: id.experience.title })).toHaveTextContent('Feb 2026 – Sekarang')
  })
})

describe('About', () => {
  const about = getAbout('en')

  it('names the six layers from the data to the product, above the skills', () => {
    wrap(<About {...about} />)
    const layers = screen.getByRole('list', { name: en.hero.figureCaption })
    const items = within(layers).getAllByRole('listitem')
    const order = ['data', 'training', 'model', 'evaluation', 'serving', 'product'] as const
    expect(items.map((item) => item.textContent)).toEqual(order.map((key) => en.hero.layers[key].name + en.hero.layers[key].detail))
    // The general life of a model, not one kind of system.
    expect(layers.textContent).not.toMatch(/retrieval|RAG|Qdrant|rerank|Llama Guard/i)
    const skills = document.querySelector(`dl[aria-label="${en.about.skillsLabel}"]`) as HTMLElement
    expect(layers.compareDocumentPosition(skills) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('is the section the nav links to', () => {
    wrap(<About {...about} />)
    expect(screen.getByRole('region', { name: en.about.title })).toHaveAttribute('id', 'about')
  })

  it('shows every bio paragraph, word for word', () => {
    const { container } = wrap(<About {...about} />)
    const shown = [...container.querySelectorAll('p.bio')].map((paragraph) => paragraph.textContent?.trim())
    expect(shown).toEqual(about.bio)
  })

  it('shows the seven skill groups all at once, each with its count and every item as a chip', () => {
    wrap(<About {...about} />)
    const list = screen.getByRole('region', { name: en.about.title }).querySelector('dl') as HTMLElement
    expect(list).toHaveAttribute('aria-label', en.about.skillsLabel)
    const terms = [...list.querySelectorAll('dt')]
    expect(terms.map((term) => term.textContent)).toEqual(about.skills.map((group) => `${group.label}${group.items.length}`))
    about.skills.forEach((group, index) => {
      const chips = [...list.querySelectorAll('dd')[index].querySelectorAll('li')]
      expect(chips.map((chip) => chip.textContent)).toEqual([...group.items])
      // Nothing is a control: there is nothing to open, and a chip is not a link.
      expect(list.querySelector('button, a')).toBeNull()
    })
  })
})

describe('Leadership', () => {
  const roles = getExperience('en').leadership

  it('lists the two leadership roles and links to the design archive', () => {
    wrap(<Leadership roles={roles} />)
    const section = screen.getByRole('region', { name: en.leadership.title })
    expect(section).toHaveAttribute('id', 'leadership')
    for (const role of roles) expect(section).toHaveTextContent(role.title)
    expect(within(section).getByRole('link', { name: en.leadership.archive })).toHaveAttribute('href', '/design')
    // A card each, and the chart beside them.
    expect(section.querySelectorAll('.lead-card')).toHaveLength(roles.length)
    const out = within(section).getAllByRole('link').filter((link) => link.getAttribute('target') === '_blank')
    expect(out.map((link) => link.getAttribute('href'))).toEqual(['https://www.instagram.com/gdgocunhas/', 'https://www.instagram.com/recursion.uh/'])
    for (const link of out) expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(within(section).getByRole('img', { name: en.leadership.figure.alt })).toBeInTheDocument()
  })
})

describe('the period of a role', () => {
  it('marks the start and the end as two dates a machine can read, and "present" as words', () => {
    wrap(<Experience roles={getExperience('en').engineering} />)
    const [current, ended] = screen.getAllByRole('listitem').filter((item) => item.querySelector('time'))
    expect([...current.querySelectorAll('time')].map((time) => time.getAttribute('datetime'))).toEqual(['2026-02'])
    expect(current).toHaveTextContent('Feb 2026 – Present')
    expect([...ended.querySelectorAll('time')].map((time) => time.getAttribute('datetime'))).toEqual(['2026-02', '2026-04'])
    expect(ended).toHaveTextContent('Feb 2026 – Apr 2026')
  })
})
