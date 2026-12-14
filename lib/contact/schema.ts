import { z } from 'zod'

/** Field names in the order the form shows them. */
export const CONTACT_FIELDS = ['name', 'message'] as const
export type ContactField = (typeof CONTACT_FIELDS)[number]

export const LIMITS = { nameMin: 2, nameMax: 80, messageMin: 10, messageMax: 4000 } as const

/** Line breaks and other control characters: never allowed in a value that ends up in a mail's subject. */
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/

/** A message written in the contact form, before it is handed to the writer's own mail app. */
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(LIMITS.nameMin)
    .max(LIMITS.nameMax)
    .refine((value) => !CONTROL_CHARACTERS.test(value)),
  message: z.string().trim().min(LIMITS.messageMin).max(LIMITS.messageMax),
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
