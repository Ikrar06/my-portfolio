import { expect, test } from '@playwright/test'

const meta = (html: string, name: string) =>
  (html.match(new RegExp(`<meta[^>]+(?:name|property)="${name}"[^>]+content="([^"]*)"`)) ?? html.match(new RegExp(`<meta[^>]+content="([^"]*)"[^>]+(?:name|property)="${name}"`)) ?? [])[1]

test.describe('what a shared link and a search result show', () => {
  for (const path of ['/', '/id', '/project', '/id/design', '/project/sulo', '/id/project/sulo', '/design/gdg-on-campus-unhas']) {
    test(`${path} has a picture for link previews, served as an image of the right size`, async ({ request }) => {
      const html = await (await request.get(path)).text()
      const image = meta(html, 'og:image')
      expect(image, 'og:image').toBeTruthy()
      expect(meta(html, 'twitter:image'), 'twitter:image').toBeTruthy()
      expect(meta(html, 'og:image:width')).toBe('1200')
      expect(meta(html, 'og:image:height')).toBe('630')
      const url = new URL(image.replace(/&amp;/g, '&'))
      const response = await request.get(url.pathname + url.search)
      expect(response.status()).toBe(200)
      expect(response.headers()['content-type']).toContain('image/png')
      expect((await response.body()).byteLength).toBeGreaterThan(5000)
    })
  }

  test('a case study and its index describe themselves, not the home page', async ({ request }) => {
    const home = meta(await (await request.get('/')).text(), 'description')
    for (const path of ['/project', '/design', '/project/sulo']) {
      const description = meta(await (await request.get(path)).text(), 'description')
      expect(description, path).toBeTruthy()
      expect(description, path).not.toBe(home)
      expect(description.length, path).toBeLessThanOrEqual(160)
    }
  })

  test('a case study tells search engines what it is and where it sits', async ({ request }) => {
    const html = await (await request.get('/id/project/sulo')).text()
    const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]))
    const graph = blocks.flatMap((block) => block['@graph'] ?? [block])
    expect(graph.map((node) => node['@type']).sort()).toEqual(['BreadcrumbList', 'CreativeWork', 'Person'])
    const work = graph.find((node) => node['@type'] === 'CreativeWork')
    expect(work.inLanguage).toBe('id')
    expect(work.url).toMatch(/\/id\/project\/sulo$/)
  })
})
