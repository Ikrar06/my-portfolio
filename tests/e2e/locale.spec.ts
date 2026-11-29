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

  test('corrects a wrongly cased prefix instead of serving English', async ({ page }) => {
    await page.goto('/ID')
    await expect(page).toHaveURL(/\/id$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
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

  // The owner's choice (2026-11-29): the address decides the language, not the device.
  test('still gets English at the root, and at a study, whatever the device says', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/localhost:\d+\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await page.goto('/project/sulo')
    await expect(page).toHaveURL(/\/project\/sulo$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('reaches Indonesian by choosing it, and the choice holds as they move through the site', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: new RegExp(en.locale.switchTo) }).click()
    await expect(page).toHaveURL(/\/id$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await page.locator('#work article a').first().click()
    await expect(page).toHaveURL(/\/id\/project\//)
  })

  test('is told by the page that an Indonesian version exists, so a search engine can offer it', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('link[rel="alternate"][hreflang="id"]')).toHaveAttribute('href', /\/id$/)
  })
})
