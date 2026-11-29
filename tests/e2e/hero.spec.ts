import { expect, test, type Locator, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

const insideViewport = async (page: Page, locator: Locator) => {
  const box = await locator.boundingBox()
  const viewport = page.viewportSize()
  return Boolean(box && viewport && box.y >= 0 && box.y + box.height <= viewport.height && box.x >= 0 && box.x + box.width <= viewport.width)
}

test.describe('hero', () => {
  test('a laptop shows the statement, the figure, the action and the title block', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    expect(await insideViewport(page, page.getByRole('heading', { level: 1 }))).toBe(true)
    expect(await insideViewport(page, page.locator('.exploded [data-plates]'))).toBe(true)
    expect(await insideViewport(page, page.getByRole('link', { name: en.hero.viewWork }))).toBe(true)
    expect(await insideViewport(page, page.locator('dl').first())).toBe(true)
  })

  // The owner's ruling (2026-11-29): the first screen is the hero alone. "Selected work" must not show until the page is scrolled.
  for (const [path, messages] of [['/', en], ['/id', id]] as const) {
    for (const [width, height] of [[1440, 900], [1360, 885], [1280, 720], [1920, 1080]] as const) {
      test(`${path} at ${width}x${height}: the hero sheet fills the first screen and the selected work starts below it`, async ({ page }) => {
        await page.setViewportSize({ width, height })
        await page.goto(path)
        const heading = await page.getByRole('heading', { level: 2, name: messages.work.title, exact: true }).boundingBox()
        const frame = await page.locator('main section').first().locator('> div').first().boundingBox()
        const block = await page.locator('main section dl').first().boundingBox()
        expect(heading?.y ?? 0).toBeGreaterThanOrEqual(height)
        // On a window too short for the hero's content the sheet runs past the screen; the work still waits below it.
        if (height < 860) return
        expect((frame?.y ?? 0) + (frame?.height ?? 0)).toBeLessThanOrEqual(height)
        // The title block closes the sheet near the foot of the screen, not somewhere in the middle of it.
        expect((block?.y ?? 0) + (block?.height ?? 0)).toBeGreaterThanOrEqual(height - 64)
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
