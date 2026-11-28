import { expect, test } from '@playwright/test'

const CASE_STUDY = '/project/nyc-311-data-mining'

/** The pathname an absolute link points at, whatever origin the build was given. */
const pathOf = async (page: import('@playwright/test').Page, selector: string) =>
  new URL((await page.locator(selector).getAttribute('href')) ?? '').pathname

test.describe('metadata', () => {
  test('a case study names its translations and its canonical address', async ({ page }) => {
    await page.goto(CASE_STUDY)
    expect(await pathOf(page, 'link[rel="alternate"][hreflang="en"]')).toBe(CASE_STUDY)
    expect(await pathOf(page, 'link[rel="alternate"][hreflang="id"]')).toBe(`/id${CASE_STUDY}`)
    expect(await pathOf(page, 'link[rel="alternate"][hreflang="x-default"]')).toBe(CASE_STUDY)
    expect(await pathOf(page, 'link[rel="canonical"]')).toBe(CASE_STUDY)
  })

  test('the Indonesian page is its own canonical address', async ({ page }) => {
    await page.goto(`/id${CASE_STUDY}`)
    expect(await pathOf(page, 'link[rel="canonical"]')).toBe(`/id${CASE_STUDY}`)
  })

  for (const pathname of ['/', '/id', '/project', '/id/project', '/design', '/id/design', CASE_STUDY]) {
    test(`${pathname} is its own canonical and social address`, async ({ page }) => {
      await page.goto(pathname)
      expect(await pathOf(page, 'link[rel="canonical"]')).toBe(pathname)
      const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content')
      expect(new URL(ogUrl ?? '').pathname).toBe(pathname)
      await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'Ikrar Gempur Tirani')
    })
  }

  test('an index page has its own social title', async ({ page }) => {
    await page.goto('/project')
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'All work')
  })

  test('the page links a favicon that exists', async ({ page, request }) => {
    await page.goto('/')
    const href = await page.locator('link[rel="icon"]').first().getAttribute('href')
    expect(href).toBeTruthy()
    expect((await request.get(href ?? '')).status()).toBe(200)
  })

  test('the social image the page names can be fetched', async ({ page, request }) => {
    for (const pathname of ['/', '/id']) {
      await page.goto(pathname)
      const image = await page.locator('meta[property="og:image"]').getAttribute('content')
      const response = await request.get(new URL(image ?? '').pathname + new URL(image ?? '').search)
      expect(response.status(), image ?? '').toBe(200)
      expect(response.headers()['content-type']).toContain('image/png')
    }
  })

  test('a case study uses its own title and summary', async ({ page }) => {
    await page.goto(CASE_STUDY)
    await expect(page).toHaveTitle(/NYC 311.* — Ikrar Gempur Tirani$/)
    const description = await page.locator('meta[name="description"]').getAttribute('content')
    expect(description).toContain('21.3M')
  })

  test('the home page describes the person in each language', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle('Ikrar Gempur Tirani — AI Engineer')
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_US')
    await page.goto('/id')
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'id_ID')
    const description = await page.locator('meta[name="description"]').getAttribute('content')
    expect(description).toContain('Universitas Hasanuddin')
  })

  test('structured data names the person without a GPA or product name', async ({ page }) => {
    await page.goto('/')
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent()
    const data = JSON.parse(raw ?? '{}')
    expect(data).toMatchObject({ '@type': 'Person', name: 'Ikrar Gempur Tirani', jobTitle: 'AI Engineer' })
    expect(raw).not.toMatch(/gpa|uniai/i)
  })
})

test.describe('crawler files', () => {
  test('sitemap lists both languages and no retired pages', async ({ request }) => {
    const response = await request.get('/sitemap.xml')
    expect(response.status()).toBe(200)
    const xml = await response.text()
    expect(xml).toContain('/id/project/nyc-311-data-mining')
    expect(xml).toContain('hreflang="id"')
    expect(xml).not.toMatch(/\/(about|contact|shots)<\/loc>/)
  })

  test('robots is generated from the site address and names the sitemap', async ({ request }) => {
    const text = await (await request.get('/robots.txt')).text()
    expect(text).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/)
    expect(text).toMatch(/Host: /)
    expect(text).not.toMatch(/Crawl-delay/)
  })

})
