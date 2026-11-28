import { contactSchema, invalidFields, type ContactReply } from './schema'
import type { RateLimiter } from './rate-limit'

export type OutgoingMessage = { name: string; email: string; message: string }

export type ContactDeps = {
  /** Delivers the message. Null when mail is not configured. */
  send: ((message: OutgoingMessage) => Promise<void>) | null
  limiter: RateLimiter
}

/** Larger than any valid message; anything bigger is refused before it is parsed. */
const MAX_BODY_BYTES = 16_000

const json = (body: ContactReply, status: number, headers?: Record<string, string>) =>
  Response.json(body, { status, headers })

/** The address a request came from, as the hosting platform reports it. */
function clientKey(request: Request): string {
  // The platform's own header cannot be written by the sender; the generic one can, so it is the last resort.
  const vouched = request.headers.get('x-vercel-forwarded-for') ?? request.headers.get('x-real-ip')
  const forwarded = vouched ?? request.headers.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || 'unknown'
}

const byteLength = (text: string) => new TextEncoder().encode(text).length

async function readBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return null
  try {
    const text = await request.text()
    return byteLength(text) > MAX_BODY_BYTES ? null : JSON.parse(text)
  } catch {
    // Not JSON: treated as an invalid message, the same as a malformed one.
    return null
  }
}

/**
 * Whether a browser on another site made this request. A browser always sends
 * Origin with a cross-site POST, and current ones add Sec-Fetch-Site. Tools
 * that send neither are not browsers and are left to the other checks.
 */
function isCrossSite(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return true
  const origin = request.headers.get('origin')
  if (origin === null) return false
  const own = [new URL(request.url).host, request.headers.get('host')]
  try {
    return !own.includes(new URL(origin).host)
  } catch {
    // "null" and other values that are not an address: an opaque origin is not this site.
    return true
  }
}

/** Only JSON is accepted: a form on another site cannot send it without the browser asking first. */
const isJson = (request: Request) => /^application\/json\b/i.test(request.headers.get('content-type') ?? '')

/**
 * Handles one submission of the contact form: refuse requests from other
 * sites, validate, drop automated senders, limit bursts, then deliver. The response never repeats what the
 * mail provider said, only that delivery is unavailable.
 */
export async function handleContact(request: Request, deps: ContactDeps): Promise<Response> {
  if (isCrossSite(request)) return json({ success: false, error: 'forbidden' }, 403)
  if (!isJson(request)) return json({ success: false, error: 'forbidden' }, 415)

  const body = await readBody(request)
  const fields = invalidFields(body)
  if (fields.length > 0) return json({ success: false, error: 'invalid', fields }, 400)

  const message = contactSchema.parse(body)
  // A filled honeypot is an automated sender. Answer as if it worked, so it learns nothing.
  if (message.trap !== '') {
    // Counted, so a real person caught by the trap would show up in the logs; nothing they wrote is recorded.
    console.warn('[contact] A message was dropped: the hidden field was filled in.')
    return json({ success: true }, 200)
  }

  const limit = deps.limiter.check(clientKey(request))
  if (!limit.allowed) {
    return json({ success: false, error: 'rate_limited' }, 429, { 'Retry-After': String(limit.retryAfterSeconds) })
  }

  if (!deps.send) {
    console.error('[contact] Mail is not configured: set RESEND_API_KEY and CONTACT_TO.')
    return json({ success: false, error: 'unavailable' }, 503)
  }

  try {
    await deps.send({ name: message.name, email: message.email, message: message.message })
    return json({ success: true }, 200)
  } catch (error) {
    console.error('[contact] The mail provider refused the message:', error)
    return json({ success: false, error: 'unavailable' }, 503)
  }
}
