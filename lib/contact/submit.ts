import { contactReplySchema, type ContactField } from './schema'

export type ContactValues = { name: string; email: string; message: string; trap: string }

/** Long enough for a slow connection, short enough that "Sending" does not last for ever. */
const TIME_LIMIT_MS = 15_000

export type ContactOutcome =
  | { kind: 'sent' }
  | { kind: 'invalid'; fields: readonly ContactField[] }
  | { kind: 'rate_limited' }
  | { kind: 'unavailable' }

const UNAVAILABLE: ContactOutcome = { kind: 'unavailable' }

/**
 * Sends one message to the contact API and says how it went. It never throws:
 * a dropped connection or a reply that cannot be read is reported as
 * `unavailable`, which the form explains to the person writing.
 */
export async function sendContact(values: ContactValues): Promise<ContactOutcome> {
  let payload: unknown
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(values),
      signal: AbortSignal.timeout(TIME_LIMIT_MS),
    })
    payload = await response.json()
  } catch {
    return UNAVAILABLE
  }

  const reply = contactReplySchema.safeParse(payload)
  if (!reply.success) return UNAVAILABLE
  if (reply.data.success) return { kind: 'sent' }
  if (reply.data.error === 'rate_limited') return { kind: 'rate_limited' }
  if (reply.data.error === 'invalid' && reply.data.fields && reply.data.fields.length > 0) {
    return { kind: 'invalid', fields: reply.data.fields }
  }
  return UNAVAILABLE
}
