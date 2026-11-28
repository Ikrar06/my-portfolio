import { expect, test, type Page } from '@playwright/test'
import manifest from '../../lib/design/dither-manifest.json'

const FINE = manifest.portrait.fine

const FIGURE = '.dither-figure'
const photo = (page: Page) => page.locator(`${FIGURE} [data-layer="photo"]`).first()
const resting = (page: Page, polarity: 'ink' | 'lit') =>
  page.locator(`${FIGURE} [data-layer="fine"][data-polarity="${polarity}"]`).first()
const entering = (page: Page) => page.locator(`${FIGURE} [data-layer="coarse"][data-polarity="lit"]`).first()
const opacity = (locator: ReturnType<typeof photo>) =>
  locator.evaluate((el) => getComputedStyle(el).opacity)

// The hero no longer shows a dithered photograph (the owner prefers not to show
// his portrait); the first dithered figures arrive with the work entries.
const PENDING = 'no dithered figure on the page until the work entries arrive in Task 5'

test.describe('dithered figure', () => {
  test.fixme(true, PENDING)

  test('the portrait is a dither only: no photograph of the owner is on the page', async ({ page }) => {
    const requested: string[] = []
    page.on('request', (request) => requested.push(request.url()))
    await page.goto('/')
    await expect(resting(page, 'lit')).toBeVisible()
    await expect(page.locator(`${FIGURE} [data-layer="photo"]`)).toHaveCount(0)
    await page.locator(FIGURE).first().hover()
    await page.waitForTimeout(300)
    expect(requested.filter((url) => /portrait-photo|foto-ikrar/.test(url))).toEqual([])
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

  test('arrives coarse and settles on the fine dither', async ({ page }) => {
    await page.goto('/')
    expect(await entering(page).evaluate((el) => getComputedStyle(el).animationName)).toBe('dither-enter-coarse')
    await expect.poll(() => opacity(entering(page)), { timeout: 2000 }).toBe('0')
    expect(await opacity(resting(page, 'lit'))).toBe('1')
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
  test.fixme(true, PENDING)

  test.use({ reducedMotion: 'reduce' })

  test('swaps instantly and skips the entrance', async ({ page }, testInfo) => {
    await page.goto('/')
    const entrance = await entering(page).evaluate((el) => parseFloat(getComputedStyle(el).animationDuration))
    expect(entrance).toBeLessThanOrEqual(0.01)
    expect(await opacity(resting(page, 'lit'))).toBe('1')

    testInfo.annotations.push({ type: 'note', description: 'the instant photograph swap is asserted in Task 5' })
  })
})

test.describe('dithered figure without JavaScript', () => {
  test.fixme(true, PENDING)

  test.use({ javaScriptEnabled: false })

  test('is still a dither', async ({ page }) => {
    await page.goto('/')
    await expect.poll(() => opacity(resting(page, 'lit')), { timeout: 2000 }).toBe('1')
    const box = await resting(page, 'lit').boundingBox()
    expect(box?.width ?? 0).toBeGreaterThan(100)
    expect(box?.height ?? 0).toBeGreaterThan(100)
  })
})
