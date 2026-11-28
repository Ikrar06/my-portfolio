import { Resend } from 'resend'
import { handleContact, type OutgoingMessage } from '@/lib/contact/handle'
import { createRateLimiter } from '@/lib/contact/rate-limit'

/** Five messages per address in ten minutes. */
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 })

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A sender built from the environment, or null when mail is not configured. */
function createSender(): ((message: OutgoingMessage) => Promise<void>) | null {
  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.CONTACT_TO
  if (!apiKey || !to) return null

  const resend = new Resend(apiKey)
  const from = process.env.RESEND_FROM || 'Portfolio <onboarding@resend.dev>'

  return async ({ name, email, message }) => {
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `Portfolio contact: ${name}`,
      text: [`Name: ${name}`, `Email: ${email}`, '', message].join('\n'),
      html: `<p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p>${escapeHtml(message).replace(/\n/g, '<br/>')}</p>`,
    })
    if (error) throw new Error(`Resend: ${error.name}: ${error.message}`)
  }
}

export function POST(request: Request): Promise<Response> {
  return handleContact(request, { send: createSender(), limiter })
}
