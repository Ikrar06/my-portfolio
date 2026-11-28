import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'

const figure = (page: Page) => page.getByRole('group', { name: en.hero.figureLabel })
const plateY = (page: Page, layer: string) =>
  page.locator(`.exploded [data-plate="${layer}"]`).evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)
const labelOpacity = (page: Page) =>
  page.locator('.exploded [data-layer-label]').first().evaluate((el) => getComputedStyle(el).opacity)
const spread = async (page: Page) => (await plateY(page, 'data')) - (await plateY(page, 'product'))

test.describe('the system figure, with a mouse', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover; see the touch tests')
  })

  test('is one closed block at rest, with its labels out of sight', async ({ page }) => {
    await page.goto('/')
    expect(await spread(page)).toBeLessThan(120)
    expect(await labelOpacity(page)).toBe('0')
  })

  test('comes apart on hover and names its layers', async ({ page }) => {
    await page.goto('/')
    const closed = await spread(page)
    await figure(page).hover()
    await expect.poll(() => spread(page), { timeout: 2000 }).toBeGreaterThan(closed + 200)
    await expect.poll(() => labelOpacity(page), { timeout: 2000 }).toBe('1')
  })

  test('closes again when the pointer leaves', async ({ page }) => {
    await page.goto('/')
    const closed = await spread(page)
    await figure(page).hover()
    await expect.poll(() => spread(page), { timeout: 2000 }).toBeGreaterThan(closed + 200)
    await page.mouse.move(2, 2)
    await expect.poll(() => spread(page), { timeout: 2000 }).toBe(closed)
  })

  test('comes apart for a keyboard user who focuses it', async ({ page }) => {
    await page.goto('/')
    const closed = await spread(page)
    await figure(page).focus()
    await expect.poll(() => spread(page), { timeout: 2000 }).toBeGreaterThan(closed + 200)
    await expect.poll(() => labelOpacity(page), { timeout: 2000 }).toBe('1')
  })

  test('moves in held steps, not a glide', async ({ page }) => {
    await page.goto('/')
    const timing = await page.locator('.exploded [data-plate="product"]').evaluate((el) => getComputedStyle(el).transitionTimingFunction)
    expect(timing).toMatch(/^steps\(/)
  })
})

test.describe('the system figure, with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('opens at once', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    const duration = await page.locator('.exploded [data-plate="product"]').evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))
    expect(duration).toBeLessThanOrEqual(0.01)
  })
})

test.describe('the system figure, on a touch screen', () => {
  test('is already taken apart, with every layer named', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'the phone profile only')
    await page.goto('/')
    // Plates are drawn at their open positions; on a touch screen none is displaced.
    expect(await spread(page)).toBe(0)
    const labels = page.getByRole('list', { name: en.hero.layersLabel }).getByRole('listitem')
    await expect(labels).toHaveCount(6)
    for (let i = 0; i < 6; i += 1) await expect(labels.nth(i)).toBeVisible()
  })
})

test.describe('the system figure, without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('still lists its six layers', async ({ page }) => {
    await page.goto('/')
    const labels = page.getByRole('list', { name: en.hero.layersLabel }).getByRole('listitem')
    await expect(labels).toHaveCount(6)
    await expect(labels.nth(3)).toContainText(en.hero.layers.model.name)
    await expect(labels.nth(3)).toContainText(en.hero.layers.model.detail)
  })
})
