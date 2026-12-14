import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'

const DARK_BG = 'rgb(14, 14, 14)'
const LIGHT_BG = 'rgb(244, 241, 234)'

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

/** Wraps the browser's view transitions so a test can see how the theme change used them. */
const watchTransitions = (page: import('@playwright/test').Page) =>
  page.addInitScript(() => {
    const record = { started: 0, lightWhenCaptured: null as boolean | null, animation: '', markedDuring: false }
    Object.assign(window, { __wipe: record })
    const native = document.startViewTransition?.bind(document)
    if (!native) return
    document.startViewTransition = ((update: () => void | Promise<void>) => {
      record.started += 1
      const transition = native(async () => {
        await update()
        record.lightWhenCaptured = document.documentElement.classList.contains('light')
        record.markedDuring = document.documentElement.hasAttribute('data-theme-wipe')
      })
      transition.ready.then(
        () => {
          record.animation = getComputedStyle(document.documentElement, '::view-transition-new(root)').animationName
        },
        () => {},
      )
      return transition
    }) as typeof document.startViewTransition
  })

const wipeRecord = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (window as unknown as { __wipe: { started: number; lightWhenCaptured: boolean | null; animation: string; markedDuring: boolean } }).__wipe)

test.describe('theme transition', () => {
  test.use({ colorScheme: 'dark' })

  test('opens the new theme as a circle from the switch, with the new theme already in place when the browser captures it', async ({ page }) => {
    await watchTransitions(page)
    await page.goto('/')
    await page.getByRole('button', { name: en.theme.toLight }).click()
    await expect(page.locator('html')).toHaveClass(/(^|\s)light(\s|$)/)
    await expect(page.locator('html')).not.toHaveAttribute('data-theme-wipe')
    const record = await wipeRecord(page)
    expect(record.started).toBe(1)
    expect(record.lightWhenCaptured).toBe(true)
    expect(record.markedDuring).toBe(true)
    expect(record.animation).toBe('theme-open')
    expect(await bodyBackground(page)).toBe(LIGHT_BG)
  })

  test('can be switched back straight away', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: en.theme.toLight }).click()
    await page.getByRole('button', { name: en.theme.toDark }).click()
    await expect(page.locator('html')).not.toHaveClass(/(^|\s)light(\s|$)/)
    await expect(page.locator('html')).not.toHaveAttribute('data-theme-wipe')
    expect(await bodyBackground(page)).toBe(DARK_BG)
  })

  test.describe('for a person who asked for less motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('changes at once, without a transition', async ({ page }) => {
      await watchTransitions(page)
      await page.goto('/')
      await page.getByRole('button', { name: en.theme.toLight }).click()
      await expect(page.locator('html')).toHaveClass(/(^|\s)light(\s|$)/)
      expect((await wipeRecord(page)).started).toBe(0)
    })
  })
})

