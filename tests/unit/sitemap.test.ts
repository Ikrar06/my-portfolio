import { describe, expect, it } from 'vitest'
import sitemap from '@/app/sitemap'
import { loadProjectIndex } from '@/lib/content/paths'
import lastmod from '@/content/lastmod.json'

describe('sitemap', () => {
  it('lists the home page in both languages', async () => {
    const urls = (await sitemap()).map((entry) => entry.url)
    expect(urls).toContain('https://ikrar.dev/')
    expect(urls).toContain('https://ikrar.dev/id')
  })

  it('lists both index pages in both languages', async () => {
    const urls = (await sitemap()).map((entry) => entry.url)
    for (const path of ['/project', '/design', '/id/project', '/id/design']) {
      expect(urls).toContain(`https://ikrar.dev${path}`)
    }
  })

  it('lists every case study in both languages', async () => {
    const urls = (await sitemap()).map((entry) => entry.url)
    for (const entry of await loadProjectIndex()) {
      const section = entry.kind === 'projects' ? 'project' : 'design'
      expect(urls).toContain(`https://ikrar.dev/${section}/${entry.slug}`)
      expect(urls).toContain(`https://ikrar.dev/id/${section}/${entry.slug}`)
    }
  })

  it('has exactly one entry per page and language', async () => {
    const urls = (await sitemap()).map((entry) => entry.url)
    expect(urls).toHaveLength((1 + 2 + 24) * 2)
    expect(new Set(urls).size).toBe(urls.length)
  })

  it('leaves out the retired pages', async () => {
    const urls = (await sitemap()).map((entry) => entry.url)
    expect(urls.filter((url) => /\/(about|contact|shots)$/.test(url))).toEqual([])
  })

  it('gives every entry its language alternates', async () => {
    for (const entry of await sitemap()) {
      expect(Object.keys(entry.alternates?.languages ?? {}).sort()).toEqual(['en', 'id', 'x-default'])
    }
  })

  it('dates every page from the dates file, the same in both languages', async () => {
    const dates: Record<string, string> = lastmod.pages
    for (const entry of await sitemap()) {
      const pathname = new URL(entry.url).pathname.replace(/^\/id(?=\/|$)/, '') || '/'
      expect(entry.lastModified, entry.url).toBe(dates[pathname])
    }
  })

  it('has a calendar date for every page in the dates file', async () => {
    const index = await loadProjectIndex()
    const expected = ['/', '/project', '/design', ...index.map((e) => `/${e.kind === 'projects' ? 'project' : 'design'}/${e.slug}`)]
    expect(Object.keys(lastmod.pages).sort()).toEqual(expected.sort())
    for (const date of Object.values(lastmod.pages)) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
