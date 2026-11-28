import { describe, expect, it } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'

const keys = (o: object, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${p}${k}.`) : [`${p}${k}`])

describe('messages', () => {
  it('has the same keys in both languages', () => {
    expect(keys(id).sort()).toEqual(keys(en).sort())
  })

  it('has no empty strings', () => {
    for (const m of [en, id]) expect(JSON.stringify(m)).not.toMatch(/:""/)
  })

  it('never names the product', () => {
    expect(JSON.stringify([en, id])).not.toMatch(/uniai/i)
  })
})
