import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

const SLUGS = [
  'pokja-ai-rag-assistant', 'sulo', 'nyc-311-data-mining',
  'smartfarm-tonasa', 'absa-financial-news', 'ecommerce-trust-simulation', 'chatbot-pustu',
  'self-driving-car-rl', 'dehazing-dcp-from-scratch', 'iconnet-opex-dashboard', 'cirebon-kuring-cafe', 'agent-hub',
]

test.describe('selected work', () => {
  for (const prefix of ['', '/id']) {
    test(`every project on the ${prefix || '/'} landing page leads to a case study that exists`, async ({ page, request }) => {
      await page.goto(prefix || '/')
      const section = page.locator('#work')
      for (const slug of SLUGS) {
        const href = `${prefix}/project/${slug}`
        await expect(section.locator(`a[href="${href}"]`).first(), slug).toBeVisible()
        expect((await request.get(href)).status(), href).toBe(200)
      }
    })
  }

  test('reads fully in Indonesian on the Indonesian page', async ({ page }) => {
    await page.goto('/id')
    const section = page.locator('#work')
    await expect(section.getByRole('heading', { level: 2 })).toHaveText(id.work.title)
    await expect(section).toContainText('Asisten akademik kampus')
    await expect(section).toContainText(id.work.allWork)
    await expect(section).not.toContainText(en.work.readCaseStudy)
    await expect(section).not.toContainText('Sensor readings become')
  })

  test('the first entry is drawn, with no image at all', async ({ page }) => {
    await page.goto('/')
    const first = page.locator('#work article').first()
    await expect(first.locator('img')).toHaveCount(0)
    await expect(first.getByRole('list', { name: en.work.figures.pipeline.label }).getByRole('listitem')).toHaveCount(6)
  })

  test('a keyboard user resolves a figure by focusing the entry link', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'no hardware keyboard on the phone profile')
    await page.goto('/')
    const entry = page.locator('#work article').nth(1)
    const photo = entry.locator('[data-layer="photo"]')
    expect(await photo.evaluate((el) => getComputedStyle(el).opacity)).toBe('0')
    await entry.getByRole('heading', { level: 3 }).getByRole('link').focus()
    await expect.poll(() => photo.evaluate((el) => getComputedStyle(el).opacity), { timeout: 1000 }).toBe('1')
  })

  test('a list row inverts under the pointer and stays readable', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    const row = page.getByRole('list', { name: en.work.moreLabel }).getByRole('link').first()
    await row.hover()
    const colours = await row.evaluate((el) => {
      const style = getComputedStyle(el)
      return { background: style.backgroundColor, text: style.color }
    })
    expect(colours).toEqual({ background: 'rgb(237, 237, 234)', text: 'rgb(10, 10, 10)' })
  })

  for (const path of ['/', '/id']) {
    test(`${path} fits a small phone without sideways scrolling`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 })
      await page.goto(path)
      await page.locator('#work').scrollIntoViewIfNeeded()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
      const clipped = await page.locator('#work h3, #work .work-row-name').evaluateAll((els) =>
        els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
      )
      expect(clipped).toEqual([])
    })
  }
})

test.describe('selected work without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('still shows every project link and both dithered figures', async ({ page }) => {
    await page.goto('/')
    const section = page.locator('#work')
    for (const slug of SLUGS) await expect(section.locator(`a[href="/project/${slug}"]`).first(), slug).toBeVisible()
    const dithers = section.locator('.dither-figure [data-layer="fine"][data-polarity="lit"]')
    await expect(dithers).toHaveCount(2)
    for (let i = 0; i < 2; i += 1) {
      const box = await dithers.nth(i).boundingBox()
      expect(box?.width ?? 0).toBeGreaterThan(100)
    }
  })
})
