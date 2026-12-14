import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'

const header = (page: Page) => page.locator('body > header, header').first()
const nav = (page: Page) => page.getByRole('navigation', { name: en.nav.label })

/** How much of the window the header covers: its ground, which on a phone draws up over the second row. */
const stuck = (page: Page) =>
  header(page).evaluate((el) => {
    const box = el.getBoundingClientRect()
    const drawn = new DOMMatrixReadOnly(getComputedStyle(el, '::before').transform).m42
    return { top: box.top, bottom: box.bottom + drawn }
  })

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
    const ground = await header(page).evaluate((el) => ({ color: getComputedStyle(el, '::before').backgroundColor, blur: getComputedStyle(el, '::before').backdropFilter }))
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
    test.skip(testInfo.project.name === 'mobile', 'no hardware keyboard on the phone profile')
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
    test.skip(testInfo.project.name === 'mobile', 'no pointer to come near')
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

  for (const [path, width] of [['/', 360], ['/id', 360], ['/', 390]] as const) {
    test(`on a phone ${path} at ${width}px draws in to one row: Sel, the sections and the two switches, none touching another`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.goto(path)
      const full = await stuck(page)
      expect(full.bottom).toBe(100)
      await scrollTo(page, '#about')
      await expect.poll(async () => (await stuck(page)).bottom).toBe(56)
      await page.waitForTimeout(500)
      const boxes = await page.locator('header').first().locator('.sel-lids, .nav-sections a, nav > div:last-child > *').evaluateAll((els) =>
        els.map((el) => (el.closest('svg')?.querySelector('.sel-lids') ? el.closest('svg')! : el).getBoundingClientRect()).map(({ left, right, top, bottom }) => ({ left, right, middle: (top + bottom) / 2 })),
      )
      expect(boxes).toHaveLength(6)
      const inOrder = [...boxes].sort((a, b) => a.left - b.left)
      inOrder.slice(1).forEach((box, index) => expect(box.left).toBeGreaterThanOrEqual(inOrder[index].right - 0.5))
      for (const box of boxes) expect(Math.abs(box.middle - 28)).toBeLessThanOrEqual(2)
      // The moved row neither widens the page nor lies over the switches.
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
      const covered = await page.locator('nav > div:last-child button, nav > div:last-child a').evaluateAll((els) =>
        els.filter((el) => {
          const box = el.getBoundingClientRect()
          return ![0.1, 0.5, 0.9].every((share) => el.contains(document.elementFromPoint(box.left + box.width * share, box.top + box.height / 2)))
        }).map((el) => el.outerHTML.slice(0, 80)),
      )
      expect(covered).toEqual([])
      // What lies under the empty second row can be pressed.
      expect(await page.evaluate(() => Boolean(document.elementFromPoint(150, 80)?.closest('header')))).toBe(false)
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
