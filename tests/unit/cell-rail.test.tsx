// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CellRail } from '@/components/site/cell-rail'
import { CELLS } from '@/lib/motion/cells'
import en from '@/messages/en.json'
import id from '@/messages/id.json'

const rail = (locale: 'en' | 'id' = 'en') => {
  const messages = locale === 'en' ? en : id
  render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <CellRail />
    </NextIntlClientProvider>,
  )
  return screen.getByRole('navigation', { name: messages.cells.label })
}

describe('CellRail', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each(['en', 'id'] as const)('links to the six sections by their own names (%s)', (locale) => {
    const m = locale === 'en' ? en : id
    const links = within(rail(locale)).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(CELLS.map((cell) => `#${cell}`))
    expect(links.map((link) => link.textContent)).toEqual([m.cells.intro, m.work.title, m.experience.title, m.about.title, m.leadership.title, m.contact.title])
  })

  it('marks the first section as the one being read until the page says otherwise', () => {
    const links = within(rail()).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual(['location', null, null, null, null, null])
  })

  it('scrolls smoothly for this one jump, and not at all for a person who asked for less motion', () => {
    vi.useFakeTimers()
    const link = within(rail()).getAllByRole('link')[1]
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    fireEvent.click(link)
    expect(document.documentElement.style.scrollBehavior).toBe('smooth')
    vi.runAllTimers()
    expect(document.documentElement.style.scrollBehavior).toBe('')
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    fireEvent.click(link)
    expect(document.documentElement.style.scrollBehavior).toBe('')
    vi.useRealTimers()
  })
})
