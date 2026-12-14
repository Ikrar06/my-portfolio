import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'
import { HERO_WORDS } from '../../lib/brand/hero-title'
import { nextControl } from './keys'

const PAGES = [['/', en], ['/id', id]] as const
const WIDTHS = [375, 1440] as const
/** One whole round of the eyes and the four words, with room to spare. */
const ROUND = 25_000

const button = (page: Page, messages: typeof en | typeof id, name: 'pauseWords' | 'playWords' = 'pauseWords') => page.getByRole('button', { name: messages.hero[name] })
const reach = (page: Page, phase: 'eyes' | 'word') => expect(page.locator('.sel-word-live')).toHaveAttribute('data-turn', phase, { timeout: 8000 })
/** The phase shown and the word in it. */
const state = (page: Page) => page.locator('.sel-word-live').evaluate((el) => `${el.getAttribute('data-turn')} ${[...el.querySelectorAll('.sel-word-text')].at(-1)?.textContent ?? ''}`)
/** Whatever is shown after a moment is still shown after more than a whole phase. */
const expectStill = async (page: Page) => {
  await page.waitForTimeout(700)
  const held = await state(page)
  await page.waitForTimeout(4000)
  expect(await state(page)).toBe(held)
  return held
}
const expectMoving = (page: Page, held: string) => expect.poll(() => state(page), { timeout: 8000 }).not.toBe(held)

test.describe('the brackets in the headline', () => {
  for (const [path, messages] of PAGES) {
    for (const width of WIDTHS) {
      test(`${path} at ${width}: no turn moves a line, the layout or the page`, async ({ page }) => {
        test.setTimeout(60_000)
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        await expect(button(page, messages)).toBeVisible()
        // Once the entrance is over nothing but the inside of the brackets may move.
        await page.waitForTimeout(1800)
        const seen = await page.evaluate(async (length) => {
          const still = () =>
            [...document.querySelectorAll('.rise-mask, .hero-follow, .sel-word, #intro dl')]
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
          return { words: [...words], layouts: layouts.size, shifts, furthest, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }
        }, ROUND)
        expect(seen.words).toEqual([...HERO_WORDS])
        expect(seen.layouts).toBe(1)
        expect(seen.shifts).toEqual([])
        // Even at the height of its rebound the bracket is inside the window.
        expect(seen.furthest).toBeLessThan(width)
        expect(seen.over).toBe(0)
      })

      test(`${path} at ${width}: the lines rise from the top down`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        const lines = await page.locator('.rise-mask').evaluateAll((els) => els.map((el) => ({ top: Math.round(el.getBoundingClientRect().top), line: Number(getComputedStyle(el).getPropertyValue('--line')) })))
        for (const [i, line] of lines.slice(1).entries()) {
          expect(line.top).toBeGreaterThanOrEqual(lines[i].top)
          expect(line.line).toBeGreaterThanOrEqual(lines[i].line)
        }
      })
    }

    test(`${path}: from 1024 up the headline is three lines, the brackets ending the first with room for the widest word`, async ({ page }) => {
      for (const [width, height] of [[1024, 768], [1280, 720], [1440, 900], [1512, 600], [1920, 1080]] as const) {
        await page.setViewportSize({ width, height })
        await page.goto(path)
        await page.waitForTimeout(1500)
        const seen = await page.evaluate(() => {
          const parts = [...document.querySelectorAll('.rise-mask')].map((el) => el.getBoundingClientRect())
          return { tops: new Set(parts.map((part) => Math.round(part.top))).size, sameLine: Math.abs(parts[0].top - parts[1].top) < 1, slot: document.querySelector('.sel-word')!.getBoundingClientRect().right, column: document.querySelector('.hero-title')!.getBoundingClientRect().right }
        })
        expect(seen, `${width}`).toMatchObject({ tops: 3, sameLine: true })
        expect(seen.slot).toBeLessThanOrEqual(seen.column)
      }
    })

    test(`${path} gives a screen reader the sentence as it is written, once`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(`Ikrar Gempur Tirani: ${messages.hero.statementLead}`)
      await expect(page.locator('h1 [aria-live], h1[aria-live]')).toHaveCount(0)
    })
  }

  test('the brackets are as tall as a capital of the headline, and easy to hit, at every width', async ({ page }) => {
    for (const width of [320, 360, 375, 390, 640, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      // While the line rises, the brackets are still cut at its edge.
      await page.waitForTimeout(1600)
      const seen = await page.evaluate(() => {
        const title = getComputedStyle(document.querySelector('h1')!)
        const pen = document.createElement('canvas').getContext('2d')!
        pen.font = `${title.fontWeight} ${title.fontSize} ${title.fontFamily}`
        const button = document.querySelector('.sel-word-live')!
        const box = button.getBoundingClientRect()
        const [x, y] = [box.left + box.width / 2, box.top + box.height / 2]
        const hit = (dx: number, dy: number) => document.elementFromPoint(x + dx, y + dy)?.closest('.sel-word-live') === button
        return {
          capital: pen.measureText('B').actualBoundingBoxAscent,
          brackets: [...button.querySelectorAll('.sel-word-half')].map((half) => half.getBoundingClientRect().height),
          hits: [hit(-21.5, 0), hit(21.5, 0), hit(0, -21.5), hit(0, 21.5)],
        }
      })
      for (const height of seen.brackets) expect(Math.abs(height - seen.capital), `${width}`).toBeLessThan(0.5)
      expect(seen.hits, `${width}`).toEqual([true, true, true, true])
    }
  })

  test('the eyes look left and right in one turn, up and down in the next, whatever the pointer does', async ({ page }) => {
    test.setTimeout(40_000)
    await page.goto('/')
    await reach(page, 'eyes')
    const turns = await page.evaluate(async () => {
      const gaze = document.querySelector('.sel-word-eyes > g')!
      const live = document.querySelector('.sel-word-live')!
      const seen: string[][] = []
      let before = ''
      const end = performance.now() + 14_000
      while (performance.now() < end && seen.length < 4) {
        await new Promise(requestAnimationFrame)
        window.dispatchEvent(new PointerEvent('pointermove', { clientX: 900, clientY: 700, pointerType: 'mouse' }))
        const phase = live.getAttribute('data-turn')!
        if (phase === 'eyes' && before !== 'eyes') seen.push([])
        before = phase
        const { m41, m42 } = new DOMMatrixReadOnly(getComputedStyle(gaze).transform)
        const look = m41 === -12 ? 'left' : m41 === 12 ? 'right' : m42 === -9 ? 'up' : m42 === 9 ? 'down' : ''
        if (look && seen.at(-1)?.at(-1) !== look) seen.at(-1)?.push(look)
      }
      return seen
    })
    expect(turns.slice(0, 2)).toEqual([['left', 'right'], ['up', 'down']])
  })

  test('a window dragged to the narrowest phone and back keeps the brackets around the eyes', async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 375, height: 740 })
    await page.goto('/')
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 740 })
      await reach(page, 'word')
      await reach(page, 'eyes')
      await page.waitForTimeout(900)
      const box = await page.evaluate(() => {
        const [mark, right] = ['.sel-word-eyes', '.sel-word-right'].map((selector) => document.querySelector(selector)!.getBoundingClientRect())
        return { mark: mark.right, bracket: right.right }
      })
      // Closed around the eyes it is Sel at rest, to the pixel.
      expect(Math.abs(box.mark - box.bracket)).toBeLessThan(1)
    }
  })

  test('pressing the brackets stops the turns where they are and starts them again', async ({ page }) => {
    await page.goto('/')
    await reach(page, 'word')
    await button(page, en).click()
    await page.mouse.move(0, 0)
    await expect(button(page, en, 'playWords')).toBeVisible()
    const held = await expectStill(page)
    await button(page, en, 'playWords').click()
    await page.mouse.move(0, 0)
    await expectMoving(page, held)
  })

  test('the turns wait under the pointer, and the eyes look ahead', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'touch screens have no hover')
    await page.goto('/')
    await reach(page, 'word')
    await reach(page, 'eyes')
    await button(page, en).hover()
    // For as long as the glances would have taken, not one is seen.
    const looks = await page.locator('.sel-word-eyes > g').evaluate(async (el) => {
      const seen = new Set<string>()
      const end = performance.now() + 2500
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame)
        seen.add(getComputedStyle(el).transform)
      }
      return [...seen]
    })
    expect(looks).toEqual(['none'])
    const held = await expectStill(page)
    await page.mouse.move(0, 0)
    await expectMoving(page, held)
  })

  test('the turns wait while the brackets hold the keyboard focus, which shows, and go on when asked to', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press(nextControl(page))
    await button(page, en).focus()
    expect(await button(page, en).evaluate((el) => [getComputedStyle(el).outlineStyle, parseFloat(getComputedStyle(el).outlineWidth) >= 2])).toEqual(['solid', true])
    const held = await expectStill(page)
    await page.keyboard.press('Enter')
    await expect(button(page, en, 'playWords')).toBeFocused()
    await page.keyboard.press('Space')
    await expectMoving(page, held)
  })

  test('the turns wait in a tab that is not in front', async ({ page }) => {
    await page.goto('/')
    await reach(page, 'eyes')
    const setHidden = (hidden: boolean) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { value, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      }, hidden)
    await setHidden(true)
    const held = await expectStill(page)
    await setHidden(false)
    await expectMoving(page, held)
  })

  test('the turns wait while the hero is off screen', async ({ page }) => {
    await page.goto('/')
    await reach(page, 'eyes')
    await page.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' }))
    await expectStill(page)
  })
})

test.describe('for a person who asked for less motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('the first word stays, nothing moves and there is nothing to pause', async ({ page }) => {
    await page.goto('/')
    const moves = await page.locator('#intro').evaluate((el) => el.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName).filter((name) => !['appear', 'leave'].includes(name)))
    expect(moves).toEqual([])
    await page.waitForTimeout(4500)
    await expect(page.locator('.sel-word-calm')).toBeVisible()
    await expect(page.locator('.sel-word-calm')).toHaveText(HERO_WORDS[0])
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
      await expect(page.locator('.sel-word-calm')).toBeVisible()
      await expect(page.locator('.sel-word-calm')).toHaveText(HERO_WORDS[0])
      await expect(page.locator('main').getByRole('link', { name: messages.hero.viewWork })).toBeVisible()
      expect(await page.locator('.rise, .hero-follow').evaluateAll((els) => els.map((el) => [getComputedStyle(el).opacity, new DOMMatrixReadOnly(getComputedStyle(el).transform).m42]).every(([opacity, y]) => opacity === '1' && y === 0))).toBe(true)
      await expect(page.getByRole('button', { name: messages.hero.pauseWords })).toHaveCount(0)
    })
  }
})
