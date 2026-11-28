import { expect, test, type Page } from '@playwright/test'
import manifest from '../../lib/design/dither-manifest.json'

const FINE = manifest.sulo.fine

const FIGURE = '.dither-figure'
const photo = (page: Page) => page.locator(`${FIGURE} [data-layer="photo"]`).first()
const resting = (page: Page, polarity: 'ink' | 'lit') =>
  page.locator(`${FIGURE} [data-layer="fine"][data-polarity="${polarity}"]`).first()
const opacity = (locator: ReturnType<typeof photo>) =>
  locator.evaluate((el) => getComputedStyle(el).opacity)

// The hero shows no photograph (the owner prefers not to show his portrait);
// the dithered figures on the landing page are the project covers.
test.describe('dithered figure', () => {

  test('no photograph of the owner is on the page', async ({ page }) => {
    const requested: string[] = []
    page.on('request', (request) => requested.push(request.url()))
    await page.goto('/')
    await page.locator('#work').scrollIntoViewIfNeeded()
    await expect(resting(page, 'lit')).toBeVisible()
    await page.waitForTimeout(300)
    expect(requested.filter((url) => /portrait|foto-ikrar/.test(url))).toEqual([])
  })

  test('shows the dither at rest, with the image it stands for hidden', async ({ page }) => {
    await page.goto('/')
    await page.locator(FIGURE).first().scrollIntoViewIfNeeded()
    await expect(resting(page, 'lit')).toBeVisible()
    expect(await opacity(photo(page))).toBe('0')
  })

  test('draws the bright areas on a dark page and the dark areas on a light one', async ({ page }) => {
    await page.goto('/')
    await expect(resting(page, 'lit')).toBeVisible()
    await expect(resting(page, 'ink')).toBeHidden()
    await page.emulateMedia({ colorScheme: 'light' })
    await page.reload()
    await expect(resting(page, 'ink')).toBeVisible()
    await expect(resting(page, 'lit')).toBeHidden()
  })

  test('resolves to the photograph on hover', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    await page.locator(FIGURE).first().hover()
    await expect.poll(() => opacity(photo(page)), { timeout: 1000 }).toBe('1')
  })

  test('returns to the dither when the pointer leaves', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    await page.locator(FIGURE).first().hover()
    await expect.poll(() => opacity(photo(page)), { timeout: 1000 }).toBe('1')
    await page.mouse.move(2, 2)
    await expect.poll(() => opacity(photo(page)), { timeout: 1000 }).toBe('0')
  })

  test('stays crisp and draws whole pixels', async ({ page }) => {
    await page.goto('/')
    const layer = resting(page, 'lit')
    expect(await layer.evaluate((el) => getComputedStyle(el).imageRendering)).toBe('pixelated')
    const box = await page.locator(`${FIGURE} [data-dither-stack]`).first().boundingBox()
    expect(box).not.toBeNull()
    expect((box?.width ?? 1) % FINE.width).toBe(0)
    expect((box?.height ?? 1) % FINE.height).toBe(0)
  })
})

test.describe('dithered figure with reduced motion', () => {

  test.use({ reducedMotion: 'reduce' })

  test('swaps to the image at once', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    await page.locator(FIGURE).first().hover()
    const delay = await photo(page).evaluate((el) => parseFloat(getComputedStyle(el).transitionDelay))
    expect(delay).toBeLessThanOrEqual(0.01)
    await expect.poll(() => opacity(photo(page)), { timeout: 500 }).toBe('1')
  })
})

test.describe('dithered figure without JavaScript', () => {

  test.use({ javaScriptEnabled: false })

  test('is still a dither', async ({ page }) => {
    await page.goto('/')
    await resting(page, 'lit').scrollIntoViewIfNeeded()
    const box = await resting(page, 'lit').boundingBox()
    expect(box?.width ?? 0).toBeGreaterThan(100)
    expect(box?.height ?? 0).toBeGreaterThan(100)
  })
})
