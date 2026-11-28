import { describe, expect, it } from 'vitest'
import { getAbout } from '@/data/about'

const GROUPS = ['languages', 'ml', 'llm', 'data', 'backend', 'apps', 'tools']

describe('getAbout', () => {
  it('says when the design work began, as the owner told it: his first year of senior high school', () => {
    expect(getAbout('en').bio.join(' ')).toMatch(/designing since my first year of high school/)
    expect(getAbout('id').bio.join(' ')).toMatch(/mendesain sejak kelas 10 SMA/)
  })

  it.each(['en', 'id'] as const)('has a short bio in %s', (locale) => {
    const { bio } = getAbout(locale)
    expect(bio.length).toBeGreaterThanOrEqual(2)
    expect(bio.length).toBeLessThanOrEqual(3)
    for (const paragraph of bio) expect(paragraph.length).toBeGreaterThan(60)
  })

  it.each(['en', 'id'] as const)('lists the seven skill groups of the CV, in order, in %s', (locale) => {
    const { skills } = getAbout(locale)
    expect(skills.map((group) => group.id)).toEqual(GROUPS)
    for (const group of skills) {
      expect(group.label.trim()).not.toBe('')
      expect(group.items.length).toBeGreaterThanOrEqual(4)
    }
  })

  it('keeps tool names untranslated and translates the group labels', () => {
    const english = getAbout('en').skills
    const indonesian = getAbout('id').skills
    expect(indonesian.map((group) => group.items)).toEqual(english.map((group) => group.items))
    expect(indonesian.map((group) => group.label)).not.toEqual(english.map((group) => group.label))
  })

  it('covers the range: language models, vision, data and products', () => {
    const items = getAbout('en').skills.flatMap((group) => group.items).join(' ')
    for (const expected of ['PyTorch', 'Hugging Face Transformers', 'vLLM', 'Polars', 'FastAPI', 'Next.js', 'Docker']) {
      expect(items).toContain(expected)
    }
  })

  it('says nothing the owner asked not to say', () => {
    for (const locale of ['en', 'id'] as const) {
      expect(JSON.stringify(getAbout(locale))).not.toMatch(/uniai|team 2|tim 2|RAG engineer/i)
    }
  })
})
