import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'
import { HERO_WORDS } from '../../lib/brand/hero-title'

const PAGES = [['/', en], ['/id', id]] as const
const WIDTHS = [375, 1440] as const
/** One whole round of the four words, with room to spare. */
const ROUND = 16_000

const word = (page: Page) => page.locator('.sel-word-text').last()
const button = (page: Page, messages: typeof en | typeof id, name: 'pauseWords' | 'playWords' = 'pauseWords') => page.getByRole('button', { name: messages.hero[name] })
const turn = (page: Page) => page.locator('.sel-word').getAttribute('data-turn')

test.describe('the word that changes in the headline', () => {
  for (const [path, messages] of PAGES) {
    for (const width of WIDTHS) {
      test(`${path} at ${width}: no word moves a line, the layout or the page`, async ({ page }) => {
        test.setTimeout(60_000)
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        await expect(button(page, messages)).toBeVisible()
        // Once the entrance is over nothing but the inside of the brackets may move.
        await page.waitForTimeout(1800)
        const seen = await page.evaluate(async (length) => {
          const still = () =>
            [...document.querySelectorAll('.rise-mask, .hero-slot, .hero-follow, .hero-pause, .sel-word, .hero-sel')]
              .map((el) => { const box = el.getBoundingClientRect(); return [box.x, box.y, box.width, box.height].map((n) => n.toFixed(1)).join() })
              .join(' ')
          const shifts: number[] = []
          const observer = new PerformanceObserver((list) => list.getEntries().forEach((entry) => shifts.push((entry as unknown as { value: number }).value)))
          observer.observe({ type: 'layout-shift' })
          const words = new Set<string>()
          const layouts = new Set<string>()
          let furthest = 0
          const end = performance.now() + length
          while (performance.now() < end) {
            await new Promise(requestAnimationFrame)
            layouts.add(still())
            const now = [...document.querySelectorAll('.sel-word-text')].at(-1)?.textContent
            if (now) words.add(now)
            furthest = Math.max(furthest, document.querySelector('.sel-word-right')!.getBoundingClientRect().right)
          }
          observer.disconnect()
          return { words: [...words], layouts: layouts.size, shifts, furthest, icon: document.querySelector('.hero-pause svg')!.getBoundingClientRect().left, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }
        }, ROUND)
        expect(seen.words.sort()).toEqual([...HERO_WORDS].sort())
        expect(seen.layouts).toBe(1)
        expect(seen.shifts).toEqual([])
        // Even at the height of its rebound the bracket stays short of the button's icon.
        expect(seen.furthest).toBeLessThan(seen.icon)
        expect(seen.over).toBe(0)
      })

      test(`${path} at ${width}: the lines rise in the order they stand in`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        const lines = await page.locator('.rise-mask').evaluateAll((els) => els.map((el) => ({ top: Math.round(el.getBoundingClientRect().top), line: Number(getComputedStyle(el).getPropertyValue('--line')) })))
        const tops = [...new Set(lines.map((line) => line.top))].sort((a, b) => a - b)
        expect(lines.map((line) => line.line)).toEqual(lines.map((line) => tops.indexOf(line.top)))
      })
    }

    test(`${path} gives a screen reader the sentence as it is written, once`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(`Ikrar Gempur Tirani: ${messages.hero.statementLead}`)
      await expect(page.locator('h1 [aria-live], h1[aria-live]')).toHaveCount(0)
    })
  }

  test('a window dragged to the narrowest phone and back keeps the brackets around the eyes and the button in line', async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 375, height: 740 })
    await page.goto('/')
    await expect(button(page, en)).toBeVisible()
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 740 })
      await page.waitForFunction(() => document.querySelector('.sel-word')?.getAttribute('data-turn') === 'word')
      await page.waitForFunction(() => document.querySelector('.sel-word')?.getAttribute('data-turn') === 'eyes')
      await page.waitForTimeout(900)
      const box = await page.evaluate(() => {
        const of = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
        const [mark, right, button, line] = ['.sel-word-eyes', '.sel-word-right', '.hero-pause', '.sel-word'].map(of)
        return { mark: mark.right, bracket: right.right, button: button.top + button.height / 2, line: line.top + line.height / 2 }
      })
      // Closed around the eyes it is Sel at rest, to the pixel.
      expect(Math.abs(box.mark - box.bracket)).toBeLessThan(1)
      expect(Math.abs(box.button - box.line)).toBeLessThan(1.5)
    }
  })

  test('the button stops the words on a whole word and starts them again', async ({ page }) => {
    await page.goto('/')
    await button(page, en).click()
    await page.mouse.move(0, 0)
    await page.waitForTimeout(1500)
    const held = await word(page).textContent()
    expect(await turn(page)).toBe('word')
    await page.waitForTimeout(4000)
    await expect(word(page)).toHaveText(held ?? '')
    await button(page, en, 'playWords').click()
    await page.mouse.move(0, 0)
    await expect(word(page)).not.toHaveText(held ?? '', { timeout: 6000 })
  })

  test('the words wait under the pointer', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    await expect(button(page, en)).toBeVisible()
    await page.locator('.hero-slot').hover()
    await page.waitForTimeout(1500)
    const held = await word(page).textContent()
    await page.waitForTimeout(4000)
    await expect(word(page)).toHaveText(held ?? '')
    await page.mouse.move(0, 0)
    await expect(word(page)).not.toHaveText(held ?? '', { timeout: 6000 })
  })

  test('the words wait while their button holds the keyboard focus, and play when it is asked to', async ({ page }) => {
    await page.goto('/')
    await expect(button(page, en)).toBeVisible()
    await page.keyboard.press('Tab')
    await button(page, en).focus()
    await page.waitForTimeout(1500)
    const held = await word(page).textContent()
    await page.waitForTimeout(4000)
    await expect(word(page)).toHaveText(held ?? '')
    await page.keyboard.press('Enter')
    await expect(button(page, en, 'playWords')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(word(page)).not.toHaveText(held ?? '', { timeout: 6000 })
  })

  test('the words wait while the hero is off screen', async ({ page }) => {
    await page.goto('/')
    await expect(button(page, en)).toBeVisible()
    await page.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' }))
    await page.waitForTimeout(1500)
    const held = await word(page).textContent()
    await page.waitForTimeout(4000)
    expect(await word(page).textContent()).toBe(held)
    expect(await turn(page)).toBe('word')
  })

  test('the big Sel looks at the first action when the keyboard reaches it', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'the eyes follow only where there is a fine pointer')
    await page.goto('/')
    await expect(button(page, en)).toBeVisible()
    const gaze = page.locator('.hero-sel .sel-lids').locator('..')
    await page.keyboard.press('Tab')
    await page.locator('main').getByRole('link', { name: en.hero.viewWork }).focus()
    await expect.poll(() => gaze.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)).toBeGreaterThan(1)
  })
})

test.describe('for a person who asked for less motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('the first word stays, nothing moves and there is nothing to pause', async ({ page }) => {
    await page.goto('/')
    const moves = await page.locator('#intro').evaluate((el) => el.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName).filter((name) => name !== 'appear'))
    expect(moves).toEqual([])
    await page.waitForTimeout(4500)
    await expect(word(page)).toHaveText(HERO_WORDS[0])
    await expect(button(page, en)).toHaveCount(0)
    expect(await page.locator('.rise, .hero-follow').evaluateAll((els) => els.every((el) => getComputedStyle(el).opacity === '1' && ['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(el).transform)))).toBe(true)
  })
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  for (const [path, messages] of PAGES) {
    test(`${path} opens with the whole headline and both actions`, async ({ page }) => {
      await page.goto(path)
      await page.waitForTimeout(1800)
      await expect(page.locator('.sel-word-text')).toHaveText(HERO_WORDS[0])
      await expect(page.locator('main').getByRole('link', { name: messages.hero.viewWork })).toBeVisible()
      expect(await page.locator('.rise, .hero-follow').evaluateAll((els) => els.map((el) => [getComputedStyle(el).opacity, new DOMMatrixReadOnly(getComputedStyle(el).transform).m42]).every(([opacity, y]) => opacity === '1' && y === 0))).toBe(true)
      await expect(page.getByRole('button', { name: messages.hero.pauseWords })).toHaveCount(0)
    })
  }
})
