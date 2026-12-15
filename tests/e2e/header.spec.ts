import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'

const header = (page: Page) => page.locator('body > header, header').first()
const nav = (page: Page) => page.getByRole('navigation', { name: en.nav.label })

/** How much of the window the header covers. */
const stuck = (page: Page) => header(page).evaluate((el) => ({ top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom }))

const wordmark = (page: Page) => page.locator('.home-word')
const opacityOf = (page: Page) => wordmark(page).evaluate((el) => Number(getComputedStyle(el).opacity))

const scrollTo = async (page: Page, selector: string) => {
  await page.locator(selector).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 60))
  await page.waitForTimeout(250)
}

test.describe('the header stays with the reader', () => {
  test('on a laptop it is one row at the top of the window however far the page is scrolled, on solid ground', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await scrollTo(page, '#about')
    const box = await stuck(page)
    expect(box.top).toBe(0)
    expect(box.bottom).toBe(56)
    await expect(nav(page).getByRole('link', { name: en.nav.contact })).toBeInViewport()
    // Text scrolls under it: the ground has to be opaque, with no blur standing in for one.
    const ground = await header(page).evaluate((el) => ({ color: getComputedStyle(el).backgroundColor, blur: getComputedStyle(el).backdropFilter }))
    expect(ground.color).toMatch(/^rgb\(/)
    expect(ground.blur).toBe('none')
  })

  test('the wordmark shrinks into Sel on the way down and comes back on the way up', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const sel = nav(page).locator('a').first().locator('svg').first()
    const before = await sel.boundingBox()
    expect(await opacityOf(page)).toBe(1)
    await scrollTo(page, '#about')
    await expect.poll(() => opacityOf(page)).toBe(0)
    await expect.poll(() => sel.boundingBox()).toEqual(before)
    await page.evaluate(() => window.scrollBy(0, -120))
    await expect.poll(() => opacityOf(page)).toBe(1)
    await page.evaluate(() => window.scrollBy(0, 200))
    await expect.poll(() => opacityOf(page)).toBe(0)
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(() => opacityOf(page)).toBe(1)
  })

  test('it opens for the keyboard', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'a phone never shows the wordmark')
    await page.goto('/')
    // Until the page has started, scrolling it does not reach the header: keep on until it answers.
    await expect(async () => {
      await page.evaluate(() => window.scrollBy(0, 100))
      expect(await opacityOf(page)).toBe(0)
    }).toPass()
    await nav(page).locator('a').first().evaluate((el: HTMLElement) => el.focus({ focusVisible: true } as FocusOptions))
    await expect.poll(() => opacityOf(page)).toBe(1)
  })

  test('Sel blinks when a mouse comes near it', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'no pointer to come near')
    await page.goto('/')
    await page.mouse.move(700, 400)
    await page.waitForTimeout(400)
    const lids = nav(page).locator('a').first().locator('.sel-lids')
    expect(await lids.evaluate((el) => el.getAnimations().length)).toBe(0)
    const box = await nav(page).locator('a').first().boundingBox()
    // Beside the lockup, not on it.
    await page.mouse.move(box!.x + box!.width + 16, box!.y + 28)
    await expect.poll(() => lids.evaluate((el) => el.getAnimations().length), { intervals: [10] }).toBe(1)
  })

  for (const path of ['/', '/id']) {
    test(`on a phone ${path} has one row: Sel, the sections and the two switches, each easy to hit and none touching another`, async ({ page }) => {
      for (const width of [320, 360, 375, 390, 600]) {
        await page.setViewportSize({ width, height: 844 })
        await page.goto(path)
        expect(await stuck(page)).toEqual({ top: 0, bottom: 56 })
        await expect(wordmark(page)).toBeHidden()
        const targets = await header(page).locator('a, button').evaluateAll((els) =>
          els.map((el) => {
            const { left, right, top, bottom } = el.getBoundingClientRect()
            const ink = document.createRange()
            ink.selectNodeContents([...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE) ?? el)
            const shown = el.querySelector('svg')?.getBoundingClientRect() ?? ink.getBoundingClientRect()
            return { left, right, height: bottom - top, width: right - left, ink: [shown.left, shown.right] }
          }),
        )
        expect(targets).toHaveLength(6)
        targets.forEach((target, index) => {
          expect(target.height).toBeGreaterThanOrEqual(44)
          expect(target.width).toBeGreaterThanOrEqual(43.9)
          if (index === 0) return
          expect(target.left, `${width}`).toBeGreaterThanOrEqual(targets[index - 1].right - 0.1)
          // What is seen of two neighbours is further apart than two words of a sentence.
          expect(target.ink[0] - targets[index - 1].ink[1], `${width}`).toBeGreaterThanOrEqual(8)
        })
        expect(targets.at(-1)!.right).toBeLessThanOrEqual(width)
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
      }
    })
  }

  for (const width of [390, 1440] as const) {
    test(`at ${width}px a section reached from the header starts below it, not under it`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.goto('/')
      await nav(page).getByRole('link', { name: en.nav.about }).click()
      await expect(page).toHaveURL(/#about$/)
      await page.waitForTimeout(400)
      const title = await page.locator('#about-title').boundingBox()
      expect(title!.y).toBeGreaterThanOrEqual((await stuck(page)).bottom)
      await expect(page.locator('#about-title')).toBeInViewport()
    })
  }

  test('it marks the section being read, and nothing while the hero is on screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const current = () => nav(page).locator('[aria-current="location"]').allInnerTexts()
    expect(await current()).toEqual([])
    await scrollTo(page, '#work')
    await expect.poll(current).toEqual([en.nav.work])
    await scrollTo(page, '#about')
    await expect.poll(current).toEqual([en.nav.about])
    await scrollTo(page, '#contact')
    await expect.poll(current).toEqual([en.nav.contact])
    // The mark is the site's orange square, and showing it moves nothing.
    const link = nav(page).getByRole('link', { name: en.nav.contact })
    expect(await link.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)).toBe('rgb(255, 90, 31)')
    const before = await nav(page).getByRole('link', { name: en.nav.about }).boundingBox()
    await scrollTo(page, '#about')
    await expect.poll(current).toEqual([en.nav.about])
    expect(await nav(page).getByRole('link', { name: en.nav.about }).boundingBox()).toEqual(before)
  })

  test('on a case study it marks Work, and the contents list stands clear of it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    await expect(nav(page).locator('[aria-current]')).toHaveText([en.nav.work])
    await page.locator('.prose').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 300))
    await page.waitForTimeout(250)
    const toc = await page.getByRole('navigation', { name: en.study.toc }).boundingBox()
    expect(toc!.y).toBeGreaterThanOrEqual((await stuck(page)).bottom + 8)
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('it still stays and still leads to every section', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/')
      await page.locator('#contact').scrollIntoViewIfNeeded()
      expect((await stuck(page)).top).toBe(0)
      await expect(nav(page).getByRole('link', { name: en.nav.work })).toHaveAttribute('href', '/#work')
    })
  })
})

test.describe('a jump from the header', () => {
  for (const width of [390, 1440]) {
    test(`at ${width}px lands every section with its title a short step under the header`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      for (const id of ['work', 'about', 'contact']) {
        await page.locator('header').getByRole('link', { name: new RegExp(`^${id}`, 'i') }).first().click()
        await expect(page).toHaveURL(new RegExp(`#${id}$`))
        // Measured once the jump has come to rest: the empty top of the section is above the window, the title is not.
        await expect
          .poll(() => page.evaluate((which) => Math.round(document.getElementById(`${which}-title`)!.getBoundingClientRect().top - document.querySelector('header')!.getBoundingClientRect().bottom), id), { timeout: 4000 })
          .toBeGreaterThanOrEqual(16)
        const gap = await page.evaluate((which) => document.getElementById(`${which}-title`)!.getBoundingClientRect().top - document.querySelector('header')!.getBoundingClientRect().bottom, id)
        expect(gap, id).toBeLessThan(96)
      }
    })
  }
})
