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
    const label = screen.getByText('Ikrar Gempur Tirani · AI Engineer')
    expect(label.compareDocumentPosition(screen.getByRole('heading', { level: 1 })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('shows Sel as decoration, in place of the old figure', () => {
    const { container } = renderHero()
    expect(container.querySelector('.hero-sel svg')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('figure')).toBeNull()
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
