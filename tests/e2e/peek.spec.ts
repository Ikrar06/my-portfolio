import { expect, test, type Page } from '@playwright/test'
import { nextControl } from './keys'

/** The little picture of a project that stands on its row in the list (components/landing/peek.tsx). */
const peek = (page: Page) => page.locator('.peek[data-on]')
const row = (page: Page, index: number) => page.locator('.work-list li').nth(index)
const boxOf = async (page: Page, selector: string, index = 0) => (await page.locator(selector).nth(index).boundingBox())!
const readable = (page: Page) =>
  page.locator('.work-list .work-row-fact').evaluateAll((all) => all.map((el) => Number(getComputedStyle(el).opacity)))

const open = async (page: Page, path = '/') => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(path)
  await row(page, 3).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.waitForTimeout(500)
}

test.describe('a look at a project from its row', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'needs a pointer that can rest')
  })

  for (const path of ['/', '/id/project']) {
    test(`${path}: stands on the row, covers no name and no half sentence, and goes with the pointer`, async ({ page }) => {
      await open(page, path)
      await row(page, 3).hover()
      await expect(peek(page)).toHaveCount(1)
      await expect(peek(page).locator('[data-scene]')).toBeVisible()
      await expect.poll(() => page.locator('.peek-card').evaluate((el) => getComputedStyle(el).opacity)).toBe('1')

      const [card, at, name, year] = [await boxOf(page, '.peek-card'), (await row(page, 3).boundingBox())!, await boxOf(page, '.work-row-kind', 3), await boxOf(page, '.work-row-year', 3)]
      expect(card.y + card.height).toBeLessThanOrEqual(at.y)
      expect(card.x).toBeGreaterThanOrEqual(name.x + name.width - 1)
      expect(card.x + card.width).toBeLessThanOrEqual(year.x + 1)

      // The sentences behind it are away, every other one can be read, its own row's too.
      const rows = await page.locator('.work-list li').evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).map(({ top, bottom }) => ({ top, bottom })))
      const expected = rows.map(({ top, bottom }) => (top < card.y + card.height && bottom > card.y ? 0 : 1))
      expect(expected[3]).toBe(1)
      expect(expected).toContain(0)
      await expect.poll(() => readable(page)).toEqual(expected)

      await page.mouse.move(2, 2)
      await expect(page.locator('.peek')).toHaveCount(0)
      await expect.poll(async () => Math.min(...(await readable(page)))).toBe(1)
    })
  }

  test('goes along to the next row and shows that one instead', async ({ page }) => {
    await open(page)
    await row(page, 3).hover()
    await expect(peek(page).locator('[data-scene]')).toBeVisible()
    const first = await peek(page).locator('[data-scene]').getAttribute('data-scene')
    await row(page, 4).hover()
    await expect.poll(() => peek(page).locator('[data-scene]').getAttribute('data-scene')).not.toBe(first)
    await expect(page.locator('.peek')).toHaveCount(1)
    await expect.poll(async () => { const [card, at] = [await boxOf(page, '.peek'), (await row(page, 4).boundingBox())!]; return Math.abs(card.y + card.height + 8 - at.y) }).toBeLessThan(1)
  })

  test('hangs under the first row, so it never leaves the list', async ({ page }) => {
    await open(page)
    await row(page, 0).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await row(page, 0).hover()
    await expect(peek(page)).toHaveCount(1)
    const [card, at] = [await boxOf(page, '.peek'), (await row(page, 0).boundingBox())!]
    expect(card.y).toBeGreaterThanOrEqual(at.y + at.height)
  })

  test('comes for the keyboard as well, and Escape puts it away without leaving the row', async ({ page }) => {
    await open(page)
    await row(page, 1).getByRole('link').focus()
    await page.keyboard.press(nextControl(page))
    await expect(peek(page)).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(peek(page)).toHaveCount(0)
    await expect(row(page, 2)).toHaveAttribute('data-active', '')
  })

  test('says nothing to a screen reader', async ({ page }) => {
    await open(page)
    await row(page, 3).hover()
    await expect(peek(page)).toHaveAttribute('aria-hidden', 'true')
    expect(await peek(page).locator('a, button, [tabindex]').count()).toBe(0)
  })

  test('grows into the card at the head of the study', async ({ page }) => {
    await open(page)
    await row(page, 3).hover()
    await expect(peek(page).locator('[data-scene]')).toBeVisible()
    await page.evaluate(() => {
      const start = document.startViewTransition?.bind(document)
      const store = window as unknown as { grown: string[] | null }
      store.grown = null
      if (!start) return
      document.startViewTransition = ((...args: Parameters<typeof start>) => {
        const transition = start(...args)
        transition.ready.then(() => { store.grown = document.getAnimations().map((one) => (one.effect as KeyframeEffect).pseudoElement ?? '') }, () => {})
        return transition
      }) as typeof document.startViewTransition
    })
    const slug = await row(page, 3).getAttribute('data-slug')
    await row(page, 3).click()
    await expect(page).toHaveURL(new RegExp(`/project/${slug}$`))
    await expect(page.locator('[data-study-scene]')).toBeVisible()
    const grown = await page.evaluate(() => (window as unknown as { grown: string[] | null }).grown)
    if (await page.evaluate(() => 'startViewTransition' in document)) expect(grown).toContain(`::view-transition-group(card-${slug})`)
  })

  test.describe('with less motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('is simply there, at its size, and its scene stands still', async ({ page }) => {
      await open(page)
      await row(page, 3).hover()
      await expect(peek(page).locator('[data-scene]')).toBeVisible()
      expect(await page.locator('.peek-card').evaluate((el) => getComputedStyle(el).scale)).toMatch(/^(1|none)$/)
      const drawn = () => peek(page).locator('[data-scene]').evaluate((el) => el.innerHTML)
      const before = await drawn()
      await page.waitForTimeout(1500)
      expect(await drawn()).toBe(before)
    })
  })
})

test('a finger gets no picture on the rows', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.endsWith('mobile'), 'the phone profile only')
  await page.goto('/')
  await row(page, 2).scrollIntoViewIfNeeded()
  await row(page, 2).evaluate((el) => el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'touch' })))
  await page.waitForTimeout(400)
  await expect(page.locator('.peek')).toHaveCount(0)
})
