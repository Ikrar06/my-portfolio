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
  const forwarded = request.headers.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || 'unknown'
}

async function readBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return null
  try {
    const text = await request.text()
    return text.length > MAX_BODY_BYTES ? null : JSON.parse(text)
  } catch {
    // Not JSON: treated as an invalid message, the same as a malformed one.
    return null
  }
}

/**
 * Handles one submission of the contact form: validate, drop automated
 * senders, limit bursts, then deliver. The response never repeats what the
 * mail provider said, only that delivery is unavailable.
 */
export async function handleContact(request: Request, deps: ContactDeps): Promise<Response> {
  const body = await readBody(request)
  const fields = invalidFields(body)
  if (fields.length > 0) return json({ success: false, error: 'invalid', fields }, 400)

  const message = contactSchema.parse(body)
  // A filled honeypot is an automated sender. Answer as if it worked, so it learns nothing.
  if (message.website !== '') return json({ success: true }, 200)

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
