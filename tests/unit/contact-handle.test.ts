import { describe, expect, it, vi } from 'vitest'
import { handleContact, type ContactDeps } from '@/lib/contact/handle'
import { createRateLimiter } from '@/lib/contact/rate-limit'

const valid = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello, I would like to talk about a role.', trap: '' }

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://ikrar.dev/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7, 10.0.0.1', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

function deps(overrides: Partial<ContactDeps> = {}): ContactDeps & { send: ReturnType<typeof vi.fn> } {
  const send = vi.fn().mockResolvedValue(undefined)
  return { send, limiter: createRateLimiter({ limit: 5, windowMs: 600_000 }), ...overrides } as ContactDeps & {
    send: ReturnType<typeof vi.fn>
  }
}

describe('handleContact', () => {
  it('sends a valid message once and says so', async () => {
    const d = deps()
    const response = await handleContact(post(valid), d)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(d.send).toHaveBeenCalledOnce()
    expect(d.send.mock.calls[0][0]).toEqual({ name: valid.name, email: valid.email, message: valid.message })
  })

  it('names the fields that are wrong and sends nothing', async () => {
    const d = deps()
    const response = await handleContact(post({ ...valid, email: 'nope', message: 'short' }), d)
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ success: false, error: 'invalid', fields: ['email', 'message'] })
    expect(d.send).not.toHaveBeenCalled()
  })

  it('answers a body that is not JSON as invalid, without throwing', async () => {
    const d = deps()
    const response = await handleContact(post('{not json'), d)
    expect(response.status).toBe(400)
    expect((await response.json()).error).toBe('invalid')
    expect(d.send).not.toHaveBeenCalled()
  })

  it('pretends to accept a message that fills the honeypot, and sends nothing', async () => {
    const d = deps()
    const response = await handleContact(post({ ...valid, trap: 'https://spam.example' }), d)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(d.send).not.toHaveBeenCalled()
  })

  it('refuses the sixth message from one address and says when to retry', async () => {
    const d = deps()
    for (let i = 0; i < 5; i += 1) expect((await handleContact(post(valid), d)).status).toBe(200)
    const response = await handleContact(post(valid), d)
    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('600')
    expect(await response.json()).toEqual({ success: false, error: 'rate_limited' })
    expect(d.send).toHaveBeenCalledTimes(5)
  })

  it('limits by the first forwarded address, so another visitor is not affected', async () => {
    const d = deps({ limiter: createRateLimiter({ limit: 1, windowMs: 600_000 }) })
    expect((await handleContact(post(valid), d)).status).toBe(200)
    expect((await handleContact(post(valid), d)).status).toBe(429)
    expect((await handleContact(post(valid, { 'x-forwarded-for': '198.51.100.9' }), d)).status).toBe(200)
  })

  it('does not spend the allowance on an invalid message', async () => {
    const d = deps({ limiter: createRateLimiter({ limit: 1, windowMs: 600_000 }) })
    expect((await handleContact(post({ ...valid, email: 'nope' }), d)).status).toBe(400)
    expect((await handleContact(post(valid), d)).status).toBe(200)
  })

  it('reports a mail failure without leaking what the provider said', async () => {
    const d = deps({ send: vi.fn().mockRejectedValue(new Error('re_secret_key rejected by smtp.internal')) })
    const response = await handleContact(post(valid), d)
    expect(response.status).toBe(503)
    const body = await response.text()
    expect(JSON.parse(body)).toEqual({ success: false, error: 'unavailable' })
    expect(body).not.toMatch(/secret|smtp/)
  })

  it('reports itself unavailable when mail is not configured', async () => {
    const response = await handleContact(post(valid), { send: null, limiter: createRateLimiter({ limit: 5, windowMs: 1000 }) })
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ success: false, error: 'unavailable' })
  })

  it('refuses an oversized body before reading it all', async () => {
    const d = deps()
    const response = await handleContact(post({ ...valid, message: 'x'.repeat(20_000) }, { 'content-length': '20200' }), d)
    expect(response.status).toBe(400)
    expect(d.send).not.toHaveBeenCalled()
  })

  it('measures the body itself, so padding an otherwise valid message does not get it through', async () => {
    const d = deps()
    const response = await handleContact(post({ ...valid, padding: 'x'.repeat(20_000) }), d)
    expect(response.status).toBe(400)
    expect(d.send).not.toHaveBeenCalled()
  })

  it('counts bytes, not characters, against the size limit', async () => {
    const d = deps()
    // 6,000 characters of three bytes each: under the limit as characters, over it as bytes.
    const response = await handleContact(post({ ...valid, padding: '€'.repeat(6_000) }), d)
    expect(response.status).toBe(400)
    expect(d.send).not.toHaveBeenCalled()
  })
})

describe('handleContact, asked from somewhere else', () => {
  const refused = { success: false, error: 'forbidden' }

  it('accepts a message the site itself posts', async () => {
    const d = deps()
    const response = await handleContact(post(valid, { origin: 'https://ikrar.dev', 'sec-fetch-site': 'same-origin' }), d)
    expect(response.status).toBe(200)
    expect(d.send).toHaveBeenCalledOnce()
  })

  it.each([
    ['another site', { origin: 'https://evil.example' }],
    ['an opaque origin', { origin: 'null' }],
    ['a look-alike host', { origin: 'https://ikrar.dev.evil.example' }],
    ['a browser that marks the request cross-site', { 'sec-fetch-site': 'cross-site' }],
  ])('refuses a message posted from %s, before reading it', async (_from, headers) => {
    const d = deps()
    const response = await handleContact(post(valid, headers), d)
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual(refused)
    expect(d.send).not.toHaveBeenCalled()
  })

  it.each(['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x'])(
    'refuses a body declared as %s, which a page on another site can send without asking',
    async (type) => {
      const d = deps()
      const response = await handleContact(post(valid, { 'content-type': type }), d)
      expect(response.status).toBe(415)
      expect(await response.json()).toEqual(refused)
      expect(d.send).not.toHaveBeenCalled()
    },
  )

  it('accepts JSON declared with a character set', async () => {
    const d = deps()
    const response = await handleContact(post(valid, { 'content-type': 'application/json; charset=utf-8' }), d)
    expect(response.status).toBe(200)
  })

  it('does not spend the sender\'s allowance on a refused request', async () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 600_000 })
    const d = deps({ limiter })
    await handleContact(post(valid, { origin: 'https://evil.example' }), d)
    const response = await handleContact(post(valid), d)
    expect(response.status).toBe(200)
  })
})

describe('handleContact, telling senders apart', () => {
  const twice = async (first: Record<string, string>, second: Record<string, string>) => {
    const d = deps({ limiter: createRateLimiter({ limit: 1, windowMs: 600_000 }) })
    await handleContact(post(valid, first), d)
    return (await handleContact(post(valid, second), d)).status
  }

  it('trusts the address the platform vouches for over one a client can write itself', async () => {
    const status = await twice(
      { 'x-vercel-forwarded-for': '198.51.100.9', 'x-forwarded-for': '203.0.113.1' },
      { 'x-vercel-forwarded-for': '198.51.100.9', 'x-forwarded-for': '203.0.113.2' },
    )
    expect(status).toBe(429)
  })

  it('falls back to the proxy\'s own header, then to the first forwarded hop', async () => {
    expect(await twice({ 'x-real-ip': '198.51.100.9', 'x-forwarded-for': '203.0.113.1' }, { 'x-real-ip': '198.51.100.9', 'x-forwarded-for': '203.0.113.2' })).toBe(429)
    expect(await twice({ 'x-forwarded-for': '203.0.113.1, 10.0.0.1' }, { 'x-forwarded-for': '203.0.113.1, 10.0.0.2' })).toBe(429)
    expect(await twice({ 'x-forwarded-for': '203.0.113.1' }, { 'x-forwarded-for': '203.0.113.2' })).toBe(200)
  })
})

describe('handleContact, when the trap is sprung', () => {
  it('records that a message was dropped, without recording anything the sender wrote', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const d = deps()
    const response = await handleContact(post({ ...valid, trap: 'https://spam.example' }), d)
    expect(response.status).toBe(200)
    expect(d.send).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledOnce()
    const logged = warn.mock.calls[0].join(' ')
    expect(logged).toMatch(/dropped/i)
    for (const secret of [valid.name, valid.email, valid.message, 'spam.example']) expect(logged).not.toContain(secret)
    warn.mockRestore()
  })
})

