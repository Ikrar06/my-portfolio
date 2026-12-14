import { describe, expect, it } from 'vitest'
import { HERO_WORDS, titleParts } from '@/lib/brand/hero-title'
import en from '@/messages/en.json'
import id from '@/messages/id.json'

describe('the headline, taken apart around its changing word', () => {
  it.each([['en', en], ['id', id]] as const)('in %s loses and adds no word', (locale, messages) => {
    const { before, after } = titleParts(messages.hero.statementLead, locale)
    expect([before, HERO_WORDS[0], ...after.map((run) => run.text)].join(' ')).toBe(messages.hero.statementLead)
    expect(after.every((run) => run.text.length > 0)).toBe(true)
  })

  it('is in the owner’s words', () => {
    expect(HERO_WORDS).toEqual(['AI', 'retrieval', 'NLP', 'vision'])
    expect(en.hero.statementLead).toBe('Building AI that works outside the notebook.')
    expect(id.hero.statementLead).toBe('Membangun AI yang tetap jalan di luar notebook.')
  })

  it.each(['en', 'id'] as const)('in %s its lines follow one another, the first after the brackets being line 2', (locale) => {
    const { after } = titleParts((locale === 'en' ? en : id).hero.statementLead, locale)
    for (const width of ['narrow', 'wide'] as const) {
      const lines = after.map((run) => run[width])
      expect(lines[0]).toBe(2)
      lines.slice(1).forEach((line, index) => expect([0, 1]).toContain(line - lines[index]))
    }
  })

  it('says so when the word is missing from a headline', () => {
    expect(() => titleParts('Building things that work', 'en')).toThrow(/AI/)
  })
})
