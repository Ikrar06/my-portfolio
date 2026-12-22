// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { ActivityCalendar } from '@/components/figure/activity-calendar'
import { FOLLOWERS, GrowthFigure } from '@/components/figure/growth-figure'
import { ContactForm } from '@/components/landing/contact-form'
import { CopyButton } from '@/components/landing/copy-button'
import { CtaBand } from '@/components/site/cta-band'
import { Footer } from '@/components/site/footer'
import { MotionProvider } from '@/components/motion/motion-provider'
import { CONTACT, CV_PATH, NAME, PROFILES } from '@/data/profile'
import { mailtoFor } from '@/lib/contact/compose'
import { invalidFields } from '@/lib/contact/schema'
import type { Activity, ActivityLevel } from '@/lib/github/activity'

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
      <MotionProvider>{node}</MotionProvider>
    </NextIntlClientProvider>,
  )

describe('a message for the mail app', () => {
  it('is addressed, given a subject and signed with the name, all safely encoded', () => {
    const link = mailtoFor({ name: 'Ada & Co', message: 'Hello there,\nline two?' }, 'to@example.com', 'Message from Ada & Co')
    expect(link.startsWith('mailto:to@example.com?subject=')).toBe(true)
    const query = new URLSearchParams(link.slice(link.indexOf('?')))
    expect(query.get('subject')).toBe('Message from Ada & Co')
    expect(query.get('body')).toBe('Hello there,\nline two?\n\nAda & Co')
    expect(link).not.toMatch(/[\n ]/)
  })

  it('needs a name and a message, and nothing else', () => {
    expect(invalidFields({ name: 'Ada', message: 'A message long enough.' })).toEqual([])
    expect(invalidFields({ name: 'A', message: 'short' })).toEqual(['name', 'message'])
    expect(invalidFields({ name: 'Ada\nBcc: x', message: 'A message long enough.' })).toEqual(['name'])
    expect(invalidFields(null)).toEqual(['name', 'message'])
  })
})

describe('ContactForm', () => {
  const assign = vi.fn()
  beforeEach(() => {
    vi.useFakeTimers()
    assign.mockReset()
    Object.defineProperty(window, 'location', { configurable: true, value: { ...window.location, assign, search: '' } })
  })
  afterEach(() => vi.useRealTimers())

  const fill = (name: string, message: string) => {
    fireEvent.change(screen.getByLabelText(en.contact.form.name), { target: { value: name } })
    fireEvent.change(screen.getByLabelText(en.contact.form.message), { target: { value: message } })
  }

  it('asks for a name and a message only, each under its own label', () => {
    wrap(<ContactForm />)
    expect(screen.getAllByRole('textbox')).toHaveLength(2)
    expect(screen.getByLabelText(en.contact.form.name)).toHaveAttribute('autocomplete', 'name')
    expect(screen.getByRole('group', { name: en.contact.form.legend })).toBeInTheDocument()
  })

  it('says what is wrong beside each field and puts the cursor in the first, without opening anything', () => {
    wrap(<ContactForm />)
    fireEvent.click(screen.getByRole('button', { name: en.contact.form.send }))
    expect(assign).not.toHaveBeenCalled()
    const name = screen.getByLabelText(en.contact.form.name)
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveFocus()
    expect(screen.getByText(en.contact.form.errors.name)).toBeInTheDocument()
    expect(screen.getByText(en.contact.form.errors.message)).toBeInTheDocument()
  })

  it('hands a message that is in order to the mail app, addressed to him, and then says so', () => {
    wrap(<ContactForm />)
    fill('Ada Lovelace', 'I would like to talk about a role.')
    const button = screen.getByRole('button', { name: en.contact.form.send })
    fireEvent.click(button)

    expect(assign).toHaveBeenCalledTimes(1)
    const link = assign.mock.calls[0][0] as string
    expect(link.startsWith(`mailto:${CONTACT.email}?`)).toBe(true)
    const query = new URLSearchParams(link.slice(link.indexOf('?')))
    expect(query.get('subject')).toBe('Message from Ada Lovelace via ikrar.dev')
    expect(query.get('body')).toBe('I would like to talk about a role.\n\nAda Lovelace')

    // While the mail app is called up the button waits, with Sel running on it.
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('data-status', 'opening')
    expect(button).toHaveTextContent(en.contact.form.sending)
    expect(screen.queryByText(en.contact.form.sent)).toBeNull()

    act(() => void vi.advanceTimersByTime(3000))
    expect(button).toBeEnabled()
    expect(button).toHaveAttribute('data-status', 'opened')
    expect(screen.getByRole('status')).toHaveTextContent(en.contact.form.sent)
  })

  it('never talks to a server', () => {
    const fetched = vi.spyOn(globalThis, 'fetch')
    wrap(<ContactForm />)
    fill('Ada Lovelace', 'I would like to talk about a role.')
    fireEvent.click(screen.getByRole('button', { name: en.contact.form.send }))
    expect(fetched).not.toHaveBeenCalled()
    fetched.mockRestore()
  })
})

describe('CopyButton', () => {
  const writeText = vi.fn()
  beforeEach(() => {
    writeText.mockReset()
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  })

  it('copies the value and strikes the stamp, which goes again', async () => {
    vi.useFakeTimers()
    writeText.mockResolvedValue(undefined)
    render(<CopyButton value="a@b.c" label="Copy address" done="Copied" />)
    const said = screen.getByRole('status')
    expect(said).toBeEmptyDOMElement()

    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Copy address' })))
    expect(writeText).toHaveBeenCalledWith('a@b.c')
    expect(said).toHaveTextContent('Copied')

    act(() => void vi.advanceTimersByTime(2000))
    expect(said).toBeEmptyDOMElement()
    vi.useRealTimers()
  })

  it('claims nothing when the clipboard refuses', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    render(<CopyButton value="a@b.c" label="Copy address" done="Copied" />)
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Copy address' })))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})

describe('GrowthFigure', () => {
  it('is one picture described in words, with the two real counts, the change and the record as text', () => {
    const { container } = wrap(<GrowthFigure />)
    const t = en.leadership.figure
    const picture = screen.getByRole('img', { name: t.alt })
    for (const text of [t.before, t.after, t.change, t.recordLabel, t.recordValue, t.unit]) expect(picture).toHaveTextContent(text)
    expect(container.querySelector('figure > figcaption')).toHaveTextContent(t.caption)
    expect(screen.getByRole('figure', { name: t.caption })).toBeInTheDocument()
    expect(container.querySelector('figcaption')).not.toHaveTextContent('FIG')
  })

  it('sets the bars in proportion to the two counts', () => {
    const { container } = wrap(<GrowthFigure />)
    const share = Number((container.querySelector('.growth-sheet') as HTMLElement).style.getPropertyValue('--share'))
    expect(share).toBeCloseTo(FOLLOWERS.before / FOLLOWERS.after, 5)
  })

  it('counts in the language of the page', () => {
    wrap(<GrowthFigure />, 'id')
    expect(screen.getByRole('img', { name: id.leadership.figure.alt })).toHaveTextContent(id.leadership.figure.after)
  })
})

describe('ActivityCalendar', () => {
  const day = (index: number) => {
    const date = new Date(Date.UTC(2026, 0, 4 + index))
    const count = index === 9 ? 12 : index % 5
    return { date: date.toISOString().slice(0, 10), weekday: date.getUTCDay(), count, level: (index === 9 ? 4 : index % 5) as ActivityLevel }
  }
  // Three weeks, the last of them two days short.
  const days = Array.from({ length: 19 }, (_, index) => day(index))
  const activity: Activity = {
    weeks: [days.slice(0, 7), days.slice(7, 14), days.slice(14)],
    total: days.reduce((sum, one) => sum + one.count, 0),
    activeDays: days.filter((one) => one.count > 0).length,
    repositories: 3,
    busiest: { date: days[9].date, weekday: days[9].weekday, count: 12 },
  } as Activity

  it('draws every day once, as a plain cell in one of five levels, in its week', () => {
    const { container } = wrap(<ActivityCalendar activity={activity} />)
    const cells = [...container.querySelectorAll('[data-day]')]
    expect(cells.map((cell) => cell.getAttribute('data-day'))).toEqual(days.map((one) => one.date))
    expect(new Set(cells.map((cell) => cell.getAttribute('data-level')))).toEqual(new Set(['0', '1', '2', '3', '4']))
    const weeks = [...container.querySelectorAll('[data-week]')]
    expect(weeks).toHaveLength(3)
    // A week that is not whole keeps the room of the days it lacks.
    for (const week of weeks) expect(week.querySelectorAll('.activity-day')).toHaveLength(7)
    expect(container.querySelector('.activity-sheet :is(svg, pattern)')).toBeNull()
  })

  it('rings only the busiest day, rests on it, and names every day for the pointer', () => {
    const { container } = wrap(<ActivityCalendar activity={activity} />)
    const ringed = container.querySelectorAll('[data-busiest]')
    expect(ringed).toHaveLength(1)
    expect(ringed[0]).toHaveAttribute('data-day', days[9].date)
    const readout = container.querySelector('[data-readout]') as HTMLElement
    expect(readout).toHaveTextContent('Busiest day: 12')
    fireEvent.pointerOver(container.querySelector(`[data-day="${days[3].date}"]`)!)
    expect(readout).toHaveTextContent('3 contributions')
    expect(container.querySelectorAll('[data-pointed]')).toHaveLength(1)
    fireEvent.pointerLeave(container.querySelector('.contents')!, { pointerType: 'mouse' })
    expect(readout).toHaveTextContent('Busiest day: 12')
  })

  it('is one picture described in words, with a legend of the five levels', () => {
    const { container } = wrap(<ActivityCalendar activity={activity} />)
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', expect.stringContaining(`${activity.total} contributions`))
    expect(container.querySelectorAll('.activity-legend [data-level]')).toHaveLength(5)
    expect(container.querySelector('figure > figcaption')).toHaveTextContent(en.about.activity.caption)
    expect(screen.getByRole('figure', { name: en.about.activity.caption })).toBeInTheDocument()
  })
})

describe('CtaBand', () => {
  it('asks its question, says what he is open to, and offers writing to him and the CV', () => {
    wrap(<CtaBand />)
    const band = screen.getByRole('region', { name: en.footer.statement })
    expect(band).toHaveAttribute('data-ground', 'signal')
    expect(en.footer.statement).toBe('Need a model trained, shipped, or both?')
    expect(id.footer.statement).toBe('Butuh model yang dilatih, dibawa ke produksi, atau keduanya?')
    expect(band).toHaveTextContent(en.footer.writeNote)
    expect(within(band).getByRole('link', { name: en.footer.write })).toHaveAttribute('href', `mailto:${CONTACT.email}`)
    const cv = within(band).getByRole('link', { name: en.footer.cv })
    expect(cv).toHaveAttribute('href', CV_PATH)
    expect(cv).toHaveAttribute('target', '_blank')
  })

  it('keeps both scenes out of the accessibility tree and out of the tab order', () => {
    const { container } = wrap(<CtaBand />)
    for (const name of ['.letter', '.cta-dot', '.cta-lockup']) {
      const part = container.querySelector(name)!
      expect(part.closest('[aria-hidden="true"]')).not.toBeNull()
      expect(part.querySelector('a, button, [tabindex]')).toBeNull()
    }
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('has the scene first, then the words, then the lockup, so a phone shows them in that order', () => {
    const { container } = wrap(<CtaBand />)
    expect([...container.querySelector('.cta-stage')!.children].map((child) => child.className)).toEqual(['cta-scene', 'cta-copy', 'cta-play'])
    // Two scenes, each its own: the lockup's parts are not the letter's.
    expect(container.querySelector('.cta-play')).toHaveAttribute('data-scene', 'crowd')
    expect(container.querySelector('.letter')).toHaveAttribute('data-scene', 'letter')
    expect(container.querySelector('.cta-play .letter')).toBeNull()
  })

  it('puts the dot on the i, in the lockup\'s own measures', () => {
    const { container } = wrap(<CtaBand />)
    const dot = container.querySelector('.cta-dot') as HTMLElement
    // The i starts where the mark and the gap end: 242.67 of 680.91 units.
    expect(parseFloat(dot.style.left)).toBeCloseTo((242.67 / 680.91) * 100, 1)
    expect(parseFloat(dot.style.top)).toBe(0)
    expect(parseFloat(dot.style.width)).toBeCloseTo((28 / 680.91) * 100, 1)
  })

  it('renders the letter\'s scene at its still moment: typed, sent and answered, with no mascot in it', () => {
    const { container } = wrap(<CtaBand />)
    const scene = container.querySelector('.letter')!
    const part = (name: string) => scene.querySelector(`[data-part="${name}"]`) as HTMLElement
    en.footer.scene.lines.forEach((line, index) => expect(part(`line-${index}`)).toHaveTextContent(line))
    en.footer.scene.reply.forEach((line, index) => expect(part(`reply-${index}`)).toHaveTextContent(line))
    expect(scene).toHaveTextContent(en.footer.scene.to)
    expect(id.footer.scene.lines).toHaveLength(en.footer.scene.lines.length)
    expect(part('sign-tick').style.opacity).toBe('1')
    expect(part('sign-plane').style.opacity).toBe('0')
    // The plane has become the answer's bubble.
    expect(part('shape').style.fill).toBe('var(--ink)')
    expect(part('shape').getAttribute('d')).toMatch(/^M[\d.]+ [\d.]+L.*Z$/)
    expect(part('stamp').style.opacity).toBe('1')
    expect(part('trail').style.strokeDashoffset).toBe('0')
    expect(part('cam').style.transform).toBe('translate(0%, 0%) scale(0.5, 0.5)')
    expect(scene.querySelector('canvas')).toBeNull()
    expect(scene.querySelector('.crowd-half, [data-gaze]')).toBeNull()
  })

  it('draws the lockup from the brand geometry, every stroke a part that can be drawn', () => {
    const { container } = wrap(<CtaBand />)
    const strokes = [...container.querySelectorAll('.cta-stroke')]
    expect(strokes.map((stroke) => stroke.getAttribute('data-part'))).toEqual(['mark-left', 'mark-right', 'w-i', 'w-k', 'w-r', 'w-a-ring', 'w-a', 'w-r-end'])
    for (const stroke of strokes) expect(stroke).toHaveAttribute('pathLength', '1')
    expect(container.querySelector('[data-part="mark-left"]')).toHaveAttribute('d', 'M88 68H52V172H88')
  })
})

describe('Footer', () => {
  const footer = (locale: 'en' | 'id' = 'en') => {
    wrap(<Footer />, locale)
    return screen.getByRole('contentinfo')
  }

  it('stands on ink in both themes, with the lockup named after him', () => {
    const foot = footer()
    expect(foot).toHaveAttribute('data-ground', 'ink')
    expect(within(foot).getByRole('img', { name: NAME })).toBeInTheDocument()
  })

  it('offers the three sections, his profiles and the address as text', () => {
    const foot = footer()
    const nav = within(foot).getByRole('navigation', { name: en.footer.explore })
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual([en.nav.work, en.nav.about, en.nav.contact])
    for (const profile of PROFILES) expect(within(foot).getByRole('link', { name: profile.name })).toHaveAttribute('href', profile.href)
    expect(foot).toHaveTextContent(CONTACT.email)
    expect(foot.querySelector(`a[href^="mailto:"]`)).toBeNull()
  })

  it('no longer carries the statement or the actions, which are in the band above', () => {
    const foot = footer()
    expect(foot).not.toHaveTextContent(en.footer.statement)
    expect(within(foot).queryByRole('link', { name: en.footer.write })).toBeNull()
    expect(within(foot).queryByRole('link', { name: en.footer.cv })).toBeNull()
  })

  it('has a way back to the top beside the switch for less motion', () => {
    const foot = footer()
    const top = within(foot).getByRole('link', { name: en.footer.top })
    expect(top).toHaveAttribute('href', '#top')
    expect(top.closest('[data-motion-control]')).not.toBeNull()
    expect(within(foot).getByRole('button', { name: en.footer.reduceMotion })).toHaveAttribute('aria-pressed', 'false')
  })

  it('reduces motion for the whole page when the switch is pressed, and frees it again', async () => {
    const foot = footer()
    const button = within(foot).getByRole('button', { name: en.footer.reduceMotion })
    await userEvent.click(button)
    expect(document.documentElement).toHaveAttribute('data-calm')
    expect(button).toHaveAttribute('aria-pressed', 'true')
    button.focus()
    await userEvent.keyboard('{Enter}')
    expect(document.documentElement).not.toHaveAttribute('data-calm')
    expect(button).toHaveAttribute('aria-pressed', 'false')
  })

  it('is on and says why on a device that asks for less motion, where it cannot be turned off', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), addEventListener: () => {}, removeEventListener: () => {} }))
    document.documentElement.setAttribute('data-calm', '')
    const foot = footer()
    const button = within(foot).getByRole('button', { name: en.footer.reduceMotion })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button).toHaveAccessibleDescription(en.footer.reduceMotionDevice)
    await userEvent.click(button)
    expect(document.documentElement).toHaveAttribute('data-calm')
    vi.unstubAllGlobals()
    document.documentElement.removeAttribute('data-calm')
  })

  it('reads in Indonesian on the Indonesian site, with links that stay there', () => {
    const foot = footer('id')
    expect(within(foot).getByRole('link', { name: id.nav.work })).toHaveAttribute('href', '/id#work')
    expect(within(foot).getByRole('link', { name: id.footer.top })).toBeInTheDocument()
    expect(within(foot).getByRole('button', { name: id.footer.reduceMotion })).toBeInTheDocument()
  })
})
