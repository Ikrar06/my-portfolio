import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'

const DARK_BG = 'rgb(10, 10, 10)'
const LIGHT_BG = 'rgb(246, 245, 240)'

const bodyBackground = (page: import('@playwright/test').Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor)

test.describe('device that prefers dark', () => {
  test.use({ colorScheme: 'dark' })

  test('is dark', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).not.toHaveClass(/(^|\s)light(\s|$)/)
    expect(await bodyBackground(page)).toBe(DARK_BG)
  })

  test('keeps an explicit choice across a reload', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: en.theme.toLight }).click()
    await expect(page.locator('html')).toHaveClass(/(^|\s)light(\s|$)/)
    await page.reload()
    await expect(page.locator('html')).toHaveClass(/(^|\s)light(\s|$)/)
    expect(await bodyBackground(page)).toBe(LIGHT_BG)
  })

  test('has no serious accessibility violations', async ({ page }) => {
    await page.goto('/')
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
  })
})

test.describe('device that prefers light', () => {
  test.use({ colorScheme: 'light' })

  test('is light', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveClass(/(^|\s)light(\s|$)/)
    expect(await bodyBackground(page)).toBe(LIGHT_BG)
  })

  test('can switch to dark', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: en.theme.toDark }).click()
    await expect(page.locator('html')).not.toHaveClass(/(^|\s)light(\s|$)/)
    expect(await bodyBackground(page)).toBe(DARK_BG)
  })

  test('has no serious accessibility violations', async ({ page }) => {
    await page.goto('/')
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
  })
})
