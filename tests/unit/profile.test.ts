import { describe, expect, it } from 'vitest'
import { CONTACT, CV_PATH, getFacts, PROFILES } from '@/data/profile'

const IDS = ['currently', 'education', 'gpa', 'basedIn', 'openTo']

describe('getFacts', () => {
  it.each(['en', 'id'] as const)('lists the five facts in order in %s', (locale) => {
    expect(getFacts(locale).map((fact) => fact.id)).toEqual(IDS)
  })

  it.each(['en', 'id'] as const)('leaves no label or value empty in %s', (locale) => {
    for (const fact of getFacts(locale)) {
      expect(fact.label.trim(), fact.id).not.toBe('')
      expect(fact.value.trim(), fact.id).not.toBe('')
    }
  })

  it('states the confirmed GPA in both languages', () => {
    const gpa = (locale: 'en' | 'id') => getFacts(locale).find((fact) => fact.id === 'gpa')
    expect(gpa('en')).toMatchObject({ label: 'GPA', value: '3.93' })
    expect(gpa('id')).toMatchObject({ label: 'IPK', value: '3,93' })
  })

  it('names the employer the way the owner asked', () => {
    for (const locale of ['en', 'id'] as const) {
      const currently = getFacts(locale).find((fact) => fact.id === 'currently')?.value ?? ''
      expect(currently).toContain('Pokja AI')
      expect(currently).toContain('LTDKA')
      expect(JSON.stringify(getFacts(locale))).not.toMatch(/uniai|team 2|tim 2|dsitd/i)
    }
  })

  it('translates the labels', () => {
    const labels = (locale: 'en' | 'id') => getFacts(locale).map((fact) => fact.label)
    expect(labels('id')).not.toEqual(labels('en'))
  })
})

describe('contact details', () => {
  it('points the CV at a PDF under /cv', () => {
    expect(CV_PATH).toMatch(/^\/cv\/.+\.pdf$/)
  })

  it('uses full addresses', () => {
    expect(CONTACT.email).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]+$/)
    expect(CONTACT.github).toMatch(/^https:\/\/github\.com\//)
    expect(CONTACT.linkedin).toMatch(/^https:\/\/www\.linkedin\.com\/in\//)
  })

  it('names Instagram as the owner gave it', () => {
    expect(CONTACT.instagram).toBe('https://www.instagram.com/krargmprr/')
  })

  it('lists the profiles once, in the order they are shown everywhere', () => {
    expect(PROFILES).toEqual([
      { name: 'GitHub', href: CONTACT.github },
      { name: 'LinkedIn', href: CONTACT.linkedin },
      { name: 'Instagram', href: CONTACT.instagram },
    ])
  })
})
