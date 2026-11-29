import { describe, expect, it } from 'vitest'
import { alternatesFor, localizedPath, pageMetadata, SITE_URL } from '@/lib/seo'

describe('SITE_URL', () => {
  it('defaults to the production address without a trailing slash', () => {
    expect(SITE_URL).toBe('https://ikrar.dev')
  })
})

describe('localizedPath', () => {
  it.each([
    ['en', '/', '/'],
    ['id', '/', '/id'],
    ['en', '/project/x', '/project/x'],
    ['id', '/project/x', '/id/project/x'],
  ] as const)('%s + %s is %s', (locale, pathname, expected) => {
    expect(localizedPath(locale, pathname)).toBe(expected)
  })

  it.each(['', 'project/x', 'https://evil.example/x'])('rejects the pathname %j', (pathname) => {
    expect(() => localizedPath('en', pathname)).toThrow(RangeError)
  })
})

describe('alternatesFor', () => {
  it('points every language at its own address', () => {
    expect(alternatesFor('/project/x')).toEqual({
      canonical: 'https://ikrar.dev/project/x',
      languages: {
        en: 'https://ikrar.dev/project/x',
        id: 'https://ikrar.dev/id/project/x',
        'x-default': 'https://ikrar.dev/project/x',
      },
    })
  })

  it('makes the canonical address follow the page language', () => {
    expect(alternatesFor('/project/x', 'id').canonical).toBe('https://ikrar.dev/id/project/x')
  })

  it('handles the home page', () => {
    expect(alternatesFor('/').languages).toEqual({
      en: 'https://ikrar.dev/',
      id: 'https://ikrar.dev/id',
      'x-default': 'https://ikrar.dev/',
    })
  })
})

describe('pageMetadata', () => {
  const meta = pageMetadata({ locale: 'id', pathname: '/project', title: 'Semua karya', description: 'Deskripsi' })

  it('makes the page its own canonical address', () => {
    expect(meta.alternates?.canonical).toBe('https://ikrar.dev/id/project')
  })

  it('describes the page itself to social previews, not the home page', () => {
    expect(meta.openGraph).toMatchObject({
      url: 'https://ikrar.dev/id/project',
      title: 'Semua karya',
      description: 'Deskripsi',
      siteName: 'Ikrar Gempur Tirani',
      locale: 'id_ID',
      type: 'website',
    })
  })

  it('marks case studies as articles', () => {
    const article = pageMetadata({ locale: 'en', pathname: '/project/x', title: 'X', description: 'D', type: 'article' })
    expect(article.openGraph).toMatchObject({ type: 'article', url: 'https://ikrar.dev/project/x', locale: 'en_US' })
  })

  it('sets the title and description', () => {
    expect(meta.title).toBe('Semua karya')
    expect(meta.description).toBe('Deskripsi')
  })

  it('keeps the description in search results to a length that is shown whole, cut at a word', () => {
    const long = 'An unofficial study companion that puts tasks, deadlines and attendance from the campus learning system next to the academic calendar, as a browser extension, an Android app and an iPhone app. It only reads, never asks for a password.'
    const meta = pageMetadata({ locale: 'en', pathname: '/project/x', title: 'X', description: long })
    const shown = meta.description as string
    expect(shown.length).toBeLessThanOrEqual(160)
    expect(shown.endsWith('…')).toBe(true)
    expect(long.startsWith(shown.slice(0, -1).trimEnd())).toBe(true)
    expect(long[shown.length - 1]).toMatch(/[\s,.;:]/)
    // A link preview has room for more: it keeps the whole sentence.
    expect(meta.openGraph?.description).toBe(long)
  })

  it('leaves a short description as written', () => {
    expect(pageMetadata({ locale: 'en', pathname: '/x', title: 'X', description: 'Short.' }).description).toBe('Short.')
  })
})
