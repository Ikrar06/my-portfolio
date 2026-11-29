import { describe, expect, it } from 'vitest'
import { formatPeriod, getExperience } from '@/data/experience'

describe('getExperience', () => {
  it.each(['en', 'id'] as const)('has three engineering and two leadership roles in %s', (locale) => {
    const { engineering, leadership } = getExperience(locale)
    expect(engineering.map((role) => role.id)).toEqual(['pokja-ai', 'icon-plus', 'cirebon-kuring'])
    expect(leadership.map((role) => role.id)).toEqual(['gdgoc', 'recursion'])
  })

  it('keeps ids and dates identical across languages', () => {
    const shape = (locale: 'en' | 'id') => {
      const { engineering, leadership } = getExperience(locale)
      return [...engineering, ...leadership].map(({ id, start, end }) => ({ id, start, end }))
    }
    expect(shape('id')).toEqual(shape('en'))
  })

  it('translates titles and summaries', () => {
    const texts = (locale: 'en' | 'id') => getExperience(locale).engineering.map((role) => role.summary)
    expect(texts('id').filter((text, i) => text === texts('en')[i])).toEqual([])
  })

  it('lists each group newest first', () => {
    for (const group of Object.values(getExperience('en'))) {
      const starts = group.map((role) => role.start)
      expect(starts).toEqual([...starts].sort().reverse())
    }
  })

  it('uses the confirmed dates', () => {
    const all = [...getExperience('en').engineering, ...getExperience('en').leadership]
    const period = Object.fromEntries(all.map((role) => [role.id, [role.start, role.end]]))
    expect(period).toEqual({
      'pokja-ai': ['2026-02', null],
      'icon-plus': ['2026-02', '2026-04'],
      'cirebon-kuring': ['2025-06', '2026-01'],
      gdgoc: ['2025-08', '2026-08'],
      recursion: ['2024-09', '2025-04'],
    })
  })

  it('names the AI employer the way the owner asked, in both languages', () => {
    for (const locale of ['en', 'id'] as const) {
      const role = getExperience(locale).engineering[0]
      expect(role.organisation).toBe('Pokja AI, LTDKA Universitas Hasanuddin')
      // The institute can be checked on the university's own domain.
      expect(role.organisationUrl).toBe('https://ltdka.unhas.ac.id')
      // ICONNET has many units; his was Sulawesi, so the link is that unit's own account (owner, 2026-11-29).
      expect(getExperience(locale).engineering[1].organisationUrl).toBe('https://www.instagram.com/iconnet.sulawesi/')
      expect(getExperience(locale).engineering[2].organisationUrl).toBe('https://www.instagram.com/cirebonkuring_caferesto/')
      // Paid, open-ended work beside his studies: part-time, not an internship and not yet appointed staff (owner, 2026-11-29).
      expect(role.title).toBe(locale === 'en' ? 'AI Engineer (Part-time)' : 'AI Engineer (Paruh Waktu)')
      expect(role.note).toMatch(/DSITD/)
      // The acronym is spelled out once, beside it, in the page's language.
      expect(role.note).toContain(locale === 'en' ? 'Institute for Digital Transformation and Artificial Intelligence' : 'Lembaga Transformasi Digital dan Kecerdasan Artifisial')
      expect(JSON.stringify(getExperience(locale))).not.toMatch(/uniai|team 2|tim 2|three-team/i)
    }
  })

  it('links only to case studies that exist on this site', () => {
    const links = getExperience('en').engineering.flatMap((role) => role.links.map((link) => link.href))
    expect(links).toEqual([
      '/project/pokja-ai-rag-assistant',
      '/project/iconnet-opex-dashboard',
      '/project/iconnet-sales-dashboard',
      '/project/cirebon-kuring-cafe',
    ])
  })
})

describe('formatPeriod', () => {
  it('writes an open period with the word for the present', () => {
    expect(formatPeriod({ start: '2026-02', end: null }, 'en', 'Present')).toBe('Feb 2026 – Present')
    expect(formatPeriod({ start: '2026-02', end: null }, 'id', 'Sekarang')).toBe('Feb 2026 – Sekarang')
  })

  it('writes a closed period with both months', () => {
    expect(formatPeriod({ start: '2025-06', end: '2026-01' }, 'en', 'Present')).toBe('Jun 2025 – Jan 2026')
    expect(formatPeriod({ start: '2025-08', end: '2026-08' }, 'id', 'Sekarang')).toBe('Agu 2025 – Agu 2026')
  })

  it('rejects a date that is not a year and a month', () => {
    expect(() => formatPeriod({ start: '2026', end: null }, 'en', 'Present')).toThrow(RangeError)
    expect(() => formatPeriod({ start: '2026-13', end: null }, 'en', 'Present')).toThrow(RangeError)
  })
})
