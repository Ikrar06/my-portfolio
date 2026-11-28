import { describe, expect, it } from 'vitest'
import { contactSchema, invalidFields } from '@/lib/contact/schema'

const valid = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello, I would like to talk about a role.', website: '' }

describe('contactSchema', () => {
  it('accepts a complete message and trims it', () => {
    const parsed = contactSchema.parse({ ...valid, name: '  Ada Lovelace  ', message: `  ${valid.message}  ` })
    expect(parsed.name).toBe('Ada Lovelace')
    expect(parsed.message).toBe(valid.message)
  })

  it('treats a missing honeypot as empty', () => {
    const withoutTrap = { name: valid.name, email: valid.email, message: valid.message }
    expect(contactSchema.parse(withoutTrap).website).toBe('')
  })

  it.each([
    ['name', 'A'],
    ['name', 'x'.repeat(81)],
    ['name', 'Ada\nBcc: someone@example.com'],
    ['email', 'not-an-email'],
    ['email', 'ada@example'],
    ['email', `${'a'.repeat(250)}@example.com`],
    ['message', 'too short'],
    ['message', 'x'.repeat(4001)],
  ])('rejects a bad %s', (field, value) => {
    expect(invalidFields({ ...valid, [field]: value })).toEqual([field])
  })

  it('reports every bad field at once, in form order', () => {
    expect(invalidFields({ name: '', email: '', message: '', website: '' })).toEqual(['name', 'email', 'message'])
  })

  it('reports nothing for a valid message', () => {
    expect(invalidFields(valid)).toEqual([])
  })

  it('rejects input that is not an object', () => {
    for (const input of [null, 'text', 42, []]) expect(invalidFields(input).length).toBeGreaterThan(0)
  })

  it('drops fields it does not know', () => {
    expect(contactSchema.parse({ ...valid, admin: true })).not.toHaveProperty('admin')
  })
})
