import { expect, test, type Locator, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

const insideViewport = async (page: Page, locator: Locator) => {
  const box = await locator.boundingBox()
  const viewport = page.viewportSize()
  return Boolean(box && viewport && box.y >= 0 && box.y + box.height <= viewport.height && box.x >= 0 && box.x + box.width <= viewport.width)
}

test.describe('hero', () => {
  test('a laptop shows the statement and the action without scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    expect(await insideViewport(page, page.getByRole('heading', { level: 1 }))).toBe(true)
    expect(await insideViewport(page, page.getByRole('link', { name: en.hero.viewWork }))).toBe(true)
  })

  // The owner's ruling (2026-12-14): the hero is as tall as what it holds. It replaces the hero that filled the first screen.
  for (const path of ['/', '/id']) {
    for (const [width, height] of [[1440, 900], [1280, 720], [1920, 1080], [1440, 1400], [375, 740]] as const) {
      test(`${path} at ${width}x${height}: the facts follow the actions with no empty room between`, async ({ page }) => {
        await page.setViewportSize({ width, height })
        await page.goto(path)
        // The entrance moves the actions up into their place.
        await page.waitForTimeout(1600)
        const actions = await page.locator('#intro [data-variant="primary"]').boundingBox()
        const strip = await page.locator('#intro > [data-ground="contrast"]').boundingBox()
        const room = (strip?.y ?? 0) - ((actions?.y ?? 0) + (actions?.height ?? 0))
        expect(room).toBeGreaterThan(0)
        expect(room).toBeLessThanOrEqual(80)
      })
    }
  }

  test('on a short laptop window the hero grows past the screen instead of squeezing its text', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 560 })
    await page.goto('/')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    const title = await page.getByRole('heading', { level: 1 }).boundingBox()
    const actions = await page.getByRole('link', { name: en.hero.viewWork }).boundingBox()
    expect((title?.y ?? 0) + (title?.height ?? 0)).toBeLessThanOrEqual(actions?.y ?? 0)
  })

  test('a phone shows the statement and the action without scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/')
    expect(await insideViewport(page, page.getByRole('heading', { level: 1 }))).toBe(true)
    expect(await insideViewport(page, page.getByRole('link', { name: en.hero.viewWork }))).toBe(true)
  })

  for (const [path, messages] of [['/', en], ['/id', id]] as const) {
    test(`${path} wraps its statement instead of overflowing a small phone`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 })
      await page.goto(path)
      const heading = page.getByRole('heading', { level: 1 })
      await expect(heading).toContainText(messages.hero.statementLead)
      expect(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
      const size = await heading.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
      expect(size).toBeGreaterThanOrEqual(36)
    })
  }

  for (const path of ['/', '/id']) {
    test(`${path} keeps every fact readable at 200% zoom on a small laptop`, async ({ page }) => {
      // 200% zoom on a 1280px screen lays out like a 640px viewport.
      await page.setViewportSize({ width: 640, height: 400 })
      await page.goto(path)
      const cells = page.locator('dl').first().locator('dt, dd')
      const count = await cells.count()
      expect(count).toBe(10)
      for (let i = 0; i < count; i += 1) {
        const fits = await cells.nth(i).evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)
        expect(fits, await cells.nth(i).innerText()).toBe(true)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    })
  }

  test('the CV link points at a file that exists', async ({ page, request }) => {
    await page.goto('/')
    const href = await page.locator('main').getByRole('link', { name: en.hero.viewCv }).getAttribute('href')
    const response = await request.get(href ?? '')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('pdf')
    // Served to be read in the browser, not forced into the downloads folder.
    expect(response.headers()['content-disposition'] ?? '').not.toContain('attachment')
  })

  test('the primary action takes the visitor to the work', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: en.hero.viewWork }).click()
    await expect(page).toHaveURL(/#work$/)
    await expect(page.locator('#work')).toBeInViewport()
  })
})
