// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { Hero } from '@/components/landing/hero'
import { MotionProvider } from '@/components/motion/motion-provider'
import { CV_PATH, getFacts } from '@/data/profile'

function renderHero(locale: 'en' | 'id' = 'en') {
  const messages = locale === 'en' ? en : id
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <MotionProvider>
        <Hero />
      </MotionProvider>
    </NextIntlClientProvider>,
  )
}

describe('Hero', () => {
  it('states what he does in the one top-level heading', () => {
    renderHero()
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(`Ikrar Gempur Tirani: ${en.hero.statementLead}`)
    expect(screen.getByText(en.hero.statementRest).tagName).toBe('P')
    expect(screen.getAllByRole('heading')).toHaveLength(1)
  })

  it.each(['en', 'id'] as const)('%s: names him and what he does above the heading', (locale) => {
    renderHero(locale)
    const label = screen.getByText('Ikrar Gempur Tirani').closest('p') as HTMLElement
    expect([...label.children].map((part) => part.textContent)).toEqual(['Ikrar Gempur Tirani', 'AI Engineer'])
    expect(label.textContent).not.toContain('·')
    expect(within(label).queryByRole('link')).toBeNull()
    expect(label.compareDocumentPosition(screen.getByRole('heading', { level: 1 })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it.each(['en', 'id'] as const)('%s: puts the hackathon win above the heading, as a link to its case study', (locale) => {
    renderHero(locale)
    const messages = locale === 'en' ? en : id
    const award = screen.getByRole('link', { name: messages.hero.award })
    expect(award).toHaveAttribute('href', locale === 'en' ? '/project/tabe-lontara' : '/id/project/tabe-lontara')
    expect(award).toHaveAttribute('data-award')
    expect(award.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(award.compareDocumentPosition(screen.getByRole('heading', { level: 1 })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('has one Sel, in the headline, which is the button that stops the turns', () => {
    const { container } = renderHero()
    const button = within(screen.getByRole('heading', { level: 1 })).getByRole('button', { name: en.hero.pauseWords })
    expect(button).toHaveAttribute('data-turn', 'eyes')
    expect(screen.getAllByRole('button')).toEqual([button])
    expect(container.querySelector('figure')).toBeNull()
    for (const svg of container.querySelectorAll('h1 svg')) expect(svg).toHaveAttribute('aria-hidden', 'true')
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

  it('does not pin him to one field in the statement as it is read out', () => {
    renderHero()
    expect(screen.getByRole('heading', { level: 1, name: /Ikrar/ }).querySelector('.sr-only')?.textContent).not.toMatch(/\b(NLP|RAG|retrieval)\b/i)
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
})
