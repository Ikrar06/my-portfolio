import { describe, expect, it } from 'vitest'
import sitemap from '@/app/sitemap'
import { loadProjectIndex } from '@/lib/content/paths'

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
    expect(urls).toHaveLength((1 + 2 + 15) * 2)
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
})
