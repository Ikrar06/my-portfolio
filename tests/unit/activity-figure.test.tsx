// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { About } from '@/components/landing/about'
import { getAbout } from '@/data/about'
import { parseActivity } from '@/lib/github/activity'
import { reply } from './fixtures/activity'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}))

const wrap = (node: React.ReactNode, locale: 'en' | 'id' = 'en') =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : id}>
      {node}
    </NextIntlClientProvider>,
  )

const activity = parseActivity(reply())

describe('the year of work on GitHub, in About', () => {
  it('is not there at all when GitHub gave nothing: no frame, no heading, no placeholder', () => {
    const { container } = wrap(<About {...getAbout('en')} activity={null} />)
    expect(container.querySelector('[data-activity]')).toBeNull()
    expect(screen.queryByText(en.about.activity.caption)).toBeNull()
  })

  it('draws every day once in each layout, in its week and on its weekday', () => {
    const { container } = wrap(<About {...getAbout('en')} activity={activity} />)
    for (const layout of ['full', 'wide', 'narrow']) {
      const days = [...container.querySelectorAll(`svg[data-layout="${layout}"] [data-day]`)]
      expect(days.map((day) => day.getAttribute('data-day'))).toEqual(activity.weeks.flat().map((day) => day.date))
      const at = (date: string) => days.find((day) => day.getAttribute('data-day') === date)!
      // Same week, later weekday: same column, lower row.
      expect(at('2026-02-04').getAttribute('x')).toBe(at('2026-02-02').getAttribute('x'))
      expect(Number(at('2026-02-04').getAttribute('y'))).toBeGreaterThan(Number(at('2026-02-02').getAttribute('y')))
      // A day of the first, partial week sits on its own weekday's row, not at the top.
      expect(at('2026-01-30').getAttribute('y')).toBe(at('2026-02-06').getAttribute('y'))
    }
  })

  it('carries tone by level and marks only the busiest day in the accent', () => {
    const { container } = wrap(<About {...getAbout('en')} activity={activity} />)
    const wide = container.querySelector('svg[data-layout="wide"]')!
    expect(wide.querySelector('[data-day="2026-02-02"]')!.getAttribute('data-level')).toBe('2')
    expect(wide.querySelectorAll('[data-busiest]')).toHaveLength(1)
    expect(wide.querySelector('[data-busiest]')!.getAttribute('data-day')).toBe('2026-02-04')
    expect(wide.querySelector('[data-busiest]')!.getAttribute('class')).toContain('fill-accent')
  })

  it('on a wide screen a day is sixteen units, eight dots of two, so its tone is a full Bayer screen', () => {
    const { container } = wrap(<About {...getAbout('en')} activity={activity} />)
    const full = container.querySelector('svg[data-layout="full"]')!
    const at = (date: string) => full.querySelector(`[data-day="${date}"]`)!
    expect(Number(at('2026-02-02').getAttribute('y')) - Number(at('2026-02-01').getAttribute('y'))).toBe(20)
    expect(full.querySelector('[data-busiest]')!.getAttribute('width')).toBe('16')
  })

  it('names every day with its date and count, for the pointer, and rests on the busiest day', () => {
    const { container } = wrap(<About {...getAbout('en')} activity={activity} />)
    const wide = container.querySelector('svg[data-layout="wide"]')!
    expect(wide.querySelector('[data-day="2026-02-02"]')!.getAttribute('data-label')).toBe('Feb 2: 4 contributions')
    expect(wide.querySelector('[data-day="2026-01-31"]')!.getAttribute('data-label')).toBe('Jan 31: 2 contributions')
    const readout = wide.querySelector('[data-readout]')!
    expect(readout.textContent).toBe(readout.getAttribute('data-rest'))
    expect(readout.textContent).toContain('19')
  })

  it('says the same thing in words: the totals in the label and as a short ruled list', () => {
    wrap(<About {...getAbout('en')} activity={activity} />)
    expect(screen.getAllByRole('img', { name: /31 contributions on 4 days.*39 repositories/ }).length).toBeGreaterThan(0)
    const facts = screen.getByRole('list', { name: en.about.activity.factsLabel })
    expect(facts.textContent).toContain('31')
    expect(facts.textContent).toContain(en.about.activity.contributions)
    expect(screen.getByText('FIG. 05')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: en.about.activity.profile })).toHaveAttribute('href', 'https://github.com/Ikrar06')
  })

  it('reads in Indonesian on the Indonesian page', () => {
    wrap(<About {...getAbout('id')} activity={activity} />, 'id')
    expect(screen.getByText(id.about.activity.caption)).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: /31 kontribusi/ }).length).toBeGreaterThan(0)
  })
})
