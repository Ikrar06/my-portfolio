import { describe, expect, it, vi } from 'vitest'
import { handleContact, type ContactDeps } from '@/lib/contact/handle'
import { createRateLimiter } from '@/lib/contact/rate-limit'

const valid = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello, I would like to talk about a role.', website: '' }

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
    const response = await handleContact(post({ ...valid, website: 'https://spam.example' }), d)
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
})
