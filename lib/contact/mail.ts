import type { OutgoingMessage } from './handle'

export type MailSettings = { apiKey: string; to: string; from: string }

export type Mail = { from: string; to: string; replyTo: string; subject: string; text: string; html: string }

/** The part of a mail provider's client this module uses. */
export type MailClient = {
  emails: { send(mail: Mail): Promise<{ error: { name: string; message: string } | null }> }
}

const DEFAULT_FROM = 'Portfolio <onboarding@resend.dev>'

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ESCAPES[character])

/** Mail settings from the environment, or null when mail is not configured. */
export function mailSettings(env: Record<string, string | undefined>): MailSettings | null {
  const apiKey = env.RESEND_API_KEY
  const to = env.CONTACT_TO
  if (!apiKey || !to) return null
  return { apiKey, to, from: env.RESEND_FROM || DEFAULT_FROM }
}

/**
 * The mail the owner receives for one message. This is the only place a
 * visitor's text becomes HTML, so everything they typed is escaped here.
 */
export function composeMail({ name, email, message }: OutgoingMessage, settings: Pick<MailSettings, 'from' | 'to'>): Mail {
  return {
    from: settings.from,
    to: settings.to,
    replyTo: email,
    subject: `Portfolio contact: ${name}`,
    text: [`Name: ${name}`, `Email: ${email}`, '', message].join('\n'),
    html: [
      `<p><strong>Name:</strong> ${escapeHtml(name)}</p>`,
      `<p><strong>Email:</strong> ${escapeHtml(email)}</p>`,
      `<p>${escapeHtml(message).replace(/\n/g, '<br/>')}</p>`,
    ].join(''),
  }
}

/** A function that delivers one message through the provider, and throws when the provider refuses it. */
export function createSender(settings: MailSettings, client: MailClient): (message: OutgoingMessage) => Promise<void> {
  return async (message) => {
    const { error } = await client.emails.send(composeMail(message, settings))
    if (error) throw new Error(`Mail provider: ${error.name}: ${error.message}`)
  }
}
