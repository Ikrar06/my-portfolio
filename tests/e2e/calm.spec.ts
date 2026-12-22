import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

/** The two ways to stop what moves: the switch in the footer and the button in the headline. */
const switchOf = (page: Page, name: string = en.footer.reduceMotion) => page.locator('.site-footer').getByRole('button', { name })

const posesOf = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((parts) => parts.map((part) => `${part.getAttribute('style')} ${part.getAttribute('d')} ${part.getAttribute('transform')}`).join('|'))

test.describe('the switch for less motion', () => {
  test('works with the keyboard, is remembered on the next page and after a reload, and can be taken back', async ({ page }) => {
    await page.goto('/')
    const button = switchOf(page)
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await button.focus()
    await page.keyboard.press('Space')
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('html')).toHaveAttribute('data-calm', '')

    await page.goto('/project/sulo')
    await expect(page.locator('html')).toHaveAttribute('data-calm', '')
    await page.reload()
    await expect(switchOf(page)).toHaveAttribute('aria-pressed', 'true')

    await switchOf(page).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('html')).not.toHaveAttribute('data-calm', '')
  })

  test('stops every scene at a still frame, keeps the first word and holds nothing back', async ({ page }) => {
    await page.goto('/')
    await switchOf(page).click()
    await page.reload()
    await page.locator('.work-card').first().scrollIntoViewIfNeeded()
    const before = await posesOf(page, '.work-card [data-part]')
    const title = await page.getByRole('heading', { level: 1 }).innerText()
    await page.waitForTimeout(3500)
    expect(await posesOf(page, '.work-card [data-part]')).toBe(before)
    expect(await page.getByRole('heading', { level: 1 }).innerText()).toBe(title)
    expect(new Set(await page.locator('main [data-reveal]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)))).toEqual(new Set(['1']))
  })

  test('is on by itself, and says why, on a device that asks for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/id')
    const button = switchOf(page, id.footer.reduceMotion)
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(button).toHaveAccessibleDescription(id.footer.reduceMotionDevice)
  })
})

test.describe('the changing word of the headline', () => {
  test('can be paused and played again with the keyboard', async ({ page }) => {
    await page.goto('/')
    const pause = page.getByRole('button', { name: en.hero.pauseWords, exact: true })
    await pause.focus()
    await page.keyboard.press('Enter')
    const play = page.getByRole('button', { name: en.hero.playWords, exact: true })
    await expect(play).toBeFocused()
    await page.waitForTimeout(600)
    const word = await page.getByRole('heading', { level: 1 }).innerText()
    await page.waitForTimeout(4000)
    expect(await page.getByRole('heading', { level: 1 }).innerText()).toBe(word)
    await page.keyboard.press('Enter')
    await expect(pause).toBeFocused()
  })
})
