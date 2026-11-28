// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import { ContactForm } from '@/components/landing/contact-form'

const t = en.contact.form
const reply = (body: unknown, status = 200) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }))

function renderForm(fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('fetch', fetchMock)
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ContactForm />
    </NextIntlClientProvider>,
  )
  return userEvent.setup()
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(t.name), 'Ada Lovelace')
  await user.type(screen.getByLabelText(t.email), 'ada@example.com')
  await user.type(screen.getByLabelText(t.message), 'Hello, I would like to talk about a role.')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ContactForm', () => {
  it('labels its three fields and names its group', () => {
    renderForm(reply({ success: true }))
    expect(screen.getByRole('group', { name: t.legend })).toBeInTheDocument()
    expect(screen.getByLabelText(t.name)).toHaveAttribute('autocomplete', 'name')
    expect(screen.getByLabelText(t.email)).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText(t.email)).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText(t.message).tagName).toBe('TEXTAREA')
  })

  it('says what is wrong with each empty field, sends nothing and moves focus to the first', async () => {
    const fetchMock = reply({ success: true })
    const user = renderForm(fetchMock)
    await user.click(screen.getByRole('button', { name: t.send }))
    for (const [label, error] of [[t.name, t.errors.name], [t.email, t.errors.email], [t.message, t.errors.message]] as const) {
      const field = screen.getByLabelText(label)
      expect(field).toHaveAttribute('aria-invalid', 'true')
      expect(field).toHaveAccessibleDescription(error)
    }
    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.getByLabelText(t.name)).toHaveFocus()
  })

  it('clears a field error once the field is corrected and the form is sent again', async () => {
    const user = renderForm(reply({ success: true }))
    await user.click(screen.getByRole('button', { name: t.send }))
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(t.sent))
    expect(screen.queryByText(t.errors.name)).not.toBeInTheDocument()
  })

  it('posts a valid message as JSON with an empty honeypot, then confirms', async () => {
    const fetchMock = reply({ success: true })
    const user = renderForm(fetchMock)
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(t.sent))
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/contact')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      message: 'Hello, I would like to talk about a role.',
      trap: '',
    })
    expect(screen.getByLabelText(t.message)).toHaveValue('')
  })

  it('keeps the honeypot away from people: unlabelled for assistive technology and out of the tab order', () => {
    const { container } = (renderForm(reply({ success: true })), { container: document.body })
    const trap = container.querySelector('input[name="contact_extra"]') as HTMLInputElement
    expect(trap).toHaveAttribute('tabindex', '-1')
    expect(trap).toHaveAttribute('autocomplete', 'off')
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it.each([
    [{ success: false, error: 'rate_limited' }, 429, t.rateLimited],
    [{ success: false, error: 'unavailable' }, 503, t.unavailable],
  ])('explains a refusal and keeps what was typed', async (body, status, message) => {
    const user = renderForm(reply(body, status))
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(message))
    expect(screen.getByLabelText(t.message)).toHaveValue('Hello, I would like to talk about a role.')
  })

  it('shows the field errors the server reports', async () => {
    const user = renderForm(reply({ success: false, error: 'invalid', fields: ['email'] }, 400))
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    await waitFor(() => expect(screen.getByLabelText(t.email)).toHaveAccessibleDescription(t.errors.email))
  })

  it('explains a network failure instead of failing silently', async () => {
    const user = renderForm(vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(t.unavailable))
  })

  it('cannot be sent twice while a message is on its way', async () => {
    let finish: (response: Response) => void = () => {}
    const fetchMock = vi.fn().mockReturnValue(new Promise<Response>((resolve) => (finish = resolve)))
    const user = renderForm(fetchMock)
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    const button = screen.getByRole('button', { name: t.sending })
    expect(button).toBeDisabled()
    await user.click(button)
    expect(fetchMock).toHaveBeenCalledOnce()
    finish(new Response(JSON.stringify({ success: true }), { status: 200 }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(t.sent))
  })

  it('treats a reply it cannot read as a failure, not as a sent message', async () => {
    const user = renderForm(vi.fn().mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 200 })))
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(t.unavailable))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('cannot be filled in before the page is interactive, so the browser never submits it on its own', () => {
    const html = renderToString(
      <NextIntlClientProvider locale="en" messages={en}>
        <ContactForm />
      </NextIntlClientProvider>,
    )
    expect(html).toMatch(/<fieldset[^>]*\sdisabled/)
  })

  it('is open for writing once the page is interactive', () => {
    renderForm(reply({ success: true }))
    expect(screen.getByRole('group', { name: t.legend })).toBeEnabled()
  })
})

describe('ContactForm, on a connection that hangs', () => {
  it('gives the request a time limit, so "Sending" cannot last for ever', async () => {
    const fetchMock = reply({ success: true })
    const user = renderForm(fetchMock)
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce())
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal)
  })

  it('names the trap field so that a browser filling in an address book entry leaves it alone', () => {
    renderForm(reply({ success: true }))
    const trap = document.querySelector('input[name="contact_extra"]') as HTMLInputElement
    expect(trap).not.toBeNull()
    expect(document.querySelector('input[name="website"]')).toBeNull()
    expect(trap.closest('label')?.textContent).not.toMatch(/website|url|company|phone|address/i)
  })
})

describe('ContactForm announcements', () => {
  it('announces each field error, so it is heard even when focus was already on the field', async () => {
    const user = renderForm(reply({ success: true }))
    await user.click(screen.getByRole('button', { name: t.send }))
    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([t.errors.name, t.errors.email, t.errors.message])
  })

  it('keeps the status region on the page while it is empty, so a sent message is announced', () => {
    renderForm(reply({ success: true }))
    const status = screen.getByRole('status')
    expect(status).toBeEmptyDOMElement()
    expect(status.className).not.toMatch(/\bhidden\b/)
  })

  it('treats a refusal for where the request came from as a failed delivery', async () => {
    const user = renderForm(reply({ success: false, error: 'forbidden' }, 403))
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(t.unavailable))
  })
})

describe('ContactForm while a message is on its way', () => {
  it('shows a ticking indicator in the button without changing what the button is called', async () => {
    const fetchMock = vi.fn().mockReturnValue(new Promise<Response>(() => {}))
    const user = renderForm(fetchMock)
    expect(document.querySelector('[data-sending-ticks]')).toBeNull()
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    const button = screen.getByRole('button', { name: t.sending })
    const ticks = button.querySelector('[data-sending-ticks]') as HTMLElement
    expect(ticks).toHaveAttribute('aria-hidden', 'true')
    expect(ticks.children).toHaveLength(3)
    expect([...ticks.children].map((tick) => (tick as HTMLElement).style.getPropertyValue('--tick'))).toEqual(['0', '1', '2'])
  })
})

describe('ContactForm messages', () => {
  it('marks a sent message as done and a failure as a problem, in more than words', async () => {
    const user = renderForm(reply({ success: true }))
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: t.send }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(t.sent))
    expect(screen.getByRole('status').querySelector('[data-marker="done"]')).not.toBeNull()
    expect(screen.getByRole('status').textContent).toBe(t.sent)
  })

  it('marks each field error as a problem without adding to what is read out', async () => {
    const user = renderForm(reply({ success: true }))
    await user.click(screen.getByRole('button', { name: t.send }))
    expect(document.querySelectorAll('[data-marker="problem"]')).toHaveLength(3)
    expect(screen.getByLabelText(t.name)).toHaveAccessibleDescription(t.errors.name)
  })
})
