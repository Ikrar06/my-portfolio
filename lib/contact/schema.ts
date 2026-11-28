import { z } from 'zod'

/** Field names in the order the form shows them. */
export const CONTACT_FIELDS = ['name', 'email', 'message'] as const
export type ContactField = (typeof CONTACT_FIELDS)[number]

export const LIMITS = { nameMin: 2, nameMax: 80, emailMax: 254, messageMin: 10, messageMax: 4000 } as const

/** Line breaks and other control characters: never allowed in a value that ends up in a mail header. */
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/

/**
 * A message from the contact form. `website` is a honeypot: a field people do
 * not see, which only automated senders fill in.
 */
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(LIMITS.nameMin)
    .max(LIMITS.nameMax)
    .refine((value) => !CONTROL_CHARACTERS.test(value)),
  email: z.string().trim().max(LIMITS.emailMax).pipe(z.email()),
  message: z.string().trim().min(LIMITS.messageMin).max(LIMITS.messageMax),
  website: z.string().max(200).default(''),
})

export type ContactMessage = z.infer<typeof contactSchema>

/** The fields of an input that fail validation, in form order. Empty when it is valid. */
export function invalidFields(input: unknown): ContactField[] {
  const result = contactSchema.safeParse(input)
  if (result.success) return []
  const failed = new Set(result.error.issues.map((issue) => issue.path[0]))
  const named = CONTACT_FIELDS.filter((field) => failed.has(field))
  // Input that is not an object at all fails every field.
  return named.length > 0 ? named : [...CONTACT_FIELDS]
}

/** Why a message was not accepted, as the API reports it. */
export const CONTACT_FAILURES = ['invalid', 'forbidden', 'rate_limited', 'unavailable'] as const
export type ContactFailure = (typeof CONTACT_FAILURES)[number]

/** What the API answers. The form parses replies with this: a reply is outside data too. */
export const contactReplySchema = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true) }),
  z.object({
    success: z.literal(false),
    error: z.enum(CONTACT_FAILURES),
    fields: z.array(z.enum(CONTACT_FIELDS)).optional(),
  }),
])

export type ContactReply = z.infer<typeof contactReplySchema>
