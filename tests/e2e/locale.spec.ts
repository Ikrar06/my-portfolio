import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

test.describe('locale routing', () => {
  test('serves English at the root', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('serves Indonesian under /id', async ({ page }) => {
    await page.goto('/id')
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
  })

  test('drops the prefix for the default locale', async ({ page }) => {
    await page.goto('/en')
    await expect(page).toHaveURL(/localhost:\d+\/$/)
  })

  test('rejects unknown locales', async ({ page }) => {
    const response = await page.goto('/fr')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: en.notFound.title })).toBeVisible()
  })

  test('does not serve English under a wrongly cased prefix', async ({ page }) => {
    const response = await page.goto('/ID')
    const landedOnIndonesian = /\/id$/.test(page.url())
    expect(landedOnIndonesian || response?.status() === 404).toBe(true)
  })

  test('switches language and stays on the same page', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: new RegExp(en.locale.switchTo) }).click()
    await expect(page).toHaveURL(/\/id$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await page.getByRole('link', { name: new RegExp(id.locale.switchTo) }).click()
    await expect(page).toHaveURL(/localhost:\d+\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })
})

test.describe('visitor whose browser prefers Indonesian', () => {
  test.use({ locale: 'id-ID' })

  test('follows the browser language on a first visit', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/id$/)
  })

  test('remembers an explicit choice', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: new RegExp(id.locale.switchTo) }).click()
    await expect(page).toHaveURL(/localhost:\d+\/$/)
    await page.goto('/')
    await expect(page).toHaveURL(/localhost:\d+\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })
})
