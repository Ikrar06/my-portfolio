import { expect, test } from '@playwright/test'

const CASE_STUDY = '/project/nyc-311-data-mining'

const hrefOf = (page: import('@playwright/test').Page, selector: string) =>
  page.locator(selector).getAttribute('href')

test.describe('metadata', () => {
  test('a case study names its translations and its canonical address', async ({ page }) => {
    await page.goto(CASE_STUDY)
    expect(await hrefOf(page, 'link[rel="alternate"][hreflang="en"]')).toMatch(/[^/]\/project\/nyc-311-data-mining$/)
    expect(await hrefOf(page, 'link[rel="alternate"][hreflang="id"]')).toMatch(/\/id\/project\/nyc-311-data-mining$/)
    expect(await hrefOf(page, 'link[rel="alternate"][hreflang="x-default"]')).not.toMatch(/\/id\//)
    expect(await hrefOf(page, 'link[rel="canonical"]')).not.toMatch(/\/id\//)
  })

  test('the Indonesian page is its own canonical address', async ({ page }) => {
    await page.goto(`/id${CASE_STUDY}`)
    expect(await hrefOf(page, 'link[rel="canonical"]')).toMatch(/\/id\/project\/nyc-311-data-mining$/)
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

  test('robots points at the sitemap', async ({ request }) => {
    const text = await (await request.get('/robots.txt')).text()
    expect(text).toMatch(/Sitemap: .+\/sitemap\.xml/)
  })

  for (const prefix of ['', '/id']) {
    test(`social image renders under "${prefix}"`, async ({ request }) => {
      const response = await request.get(`${prefix}/opengraph-image`)
      expect(response.status()).toBe(200)
      expect(response.headers()['content-type']).toContain('image/png')
    })
  }
})
