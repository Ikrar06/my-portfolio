import { Resend } from 'resend'
import { handleContact } from '@/lib/contact/handle'
import { createSender, mailSettings } from '@/lib/contact/mail'
import { createRateLimiter } from '@/lib/contact/rate-limit'

/** Five messages per address in ten minutes. */
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 })

export function POST(request: Request): Promise<Response> {
  const settings = mailSettings(process.env)
  const send = settings ? createSender(settings, new Resend(settings.apiKey)) : null
  return handleContact(request, { send, limiter })
}
