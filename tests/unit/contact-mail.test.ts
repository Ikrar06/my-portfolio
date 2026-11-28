import { describe, expect, it, vi } from 'vitest'
import { composeMail, createSender, mailSettings } from '@/lib/contact/mail'

const settings = { apiKey: 'test-key', to: 'owner@example.com', from: 'Portfolio <site@example.com>' }
const message = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'First line\nSecond line' }

describe('mailSettings', () => {
  it('is null until both the key and the recipient are set', () => {
    expect(mailSettings({})).toBeNull()
    expect(mailSettings({ RESEND_API_KEY: 'k' })).toBeNull()
    expect(mailSettings({ CONTACT_TO: 'owner@example.com' })).toBeNull()
    expect(mailSettings({ RESEND_API_KEY: '', CONTACT_TO: 'owner@example.com' })).toBeNull()
  })

  it('uses the given sender address, or the provider default', () => {
    expect(mailSettings({ RESEND_API_KEY: 'k', CONTACT_TO: 'o@example.com', RESEND_FROM: 'Me <me@example.com>' })).toEqual({
      apiKey: 'k',
      to: 'o@example.com',
      from: 'Me <me@example.com>',
    })
    expect(mailSettings({ RESEND_API_KEY: 'k', CONTACT_TO: 'o@example.com' })?.from).toBe('Portfolio <onboarding@resend.dev>')
  })
})

describe('composeMail', () => {
  it('addresses the owner, replies to the sender and names the sender in the subject', () => {
    expect(composeMail(message, settings)).toMatchObject({
      from: settings.from,
      to: settings.to,
      replyTo: message.email,
      subject: 'Portfolio contact: Ada Lovelace',
    })
  })

  it('carries the message as plain text, unchanged', () => {
    expect(composeMail(message, settings).text).toBe('Name: Ada Lovelace\nEmail: ada@example.com\n\nFirst line\nSecond line')
  })

  it('keeps line breaks in the HTML part', () => {
    expect(composeMail(message, settings).html).toContain('First line<br/>Second line')
  })

  it('escapes everything a sender typed before it becomes HTML', () => {
    const hostile = {
      name: '<img src=x onerror=1> & "co"',
      email: 'a\'b@example.com',
      message: '<script>alert(1)</script>\n<a href="https://evil.example">click</a>',
    }
    const { html } = composeMail(hostile, settings)
    expect(html).not.toMatch(/<(img|script|a)\b/)
    expect(html).toContain('&lt;img src=x onerror=1&gt; &amp; &quot;co&quot;')
    expect(html).toContain('a&#39;b@example.com')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;<br/>&lt;a href=&quot;https://evil.example&quot;&gt;click&lt;/a&gt;')
  })
})

describe('createSender', () => {
  it('hands the composed mail to the provider', async () => {
    const send = vi.fn().mockResolvedValue({ error: null })
    await createSender(settings, { emails: { send } })(message)
    expect(send).toHaveBeenCalledExactlyOnceWith(composeMail(message, settings))
  })

  it('fails loudly when the provider reports an error, so the visitor is told to use email', async () => {
    const send = vi.fn().mockResolvedValue({ error: { name: 'validation_error', message: 'Domain not verified' } })
    await expect(createSender(settings, { emails: { send } })(message)).rejects.toThrow('validation_error: Domain not verified')
  })
})
