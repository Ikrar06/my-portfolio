import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'

const header = (page: Page) => page.locator('body > header, header').first()
const nav = (page: Page) => page.getByRole('navigation', { name: en.nav.label })

/** How much of the header is on screen, from the top of the window down. */
const stuck = (page: Page) => header(page).evaluate((el) => ({ top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom }))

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
    // Room for the mark at twice its pixel grid and the name beside it, and no more.
    expect(box.bottom).toBeGreaterThanOrEqual(56)
    expect(box.bottom).toBeLessThanOrEqual(58)
    await expect(nav(page).getByRole('link', { name: en.nav.contact })).toBeInViewport()
    // Text scrolls under it: the ground has to be opaque, with no blur standing in for one.
    const ground = await header(page).evaluate((el) => ({ color: getComputedStyle(el).backgroundColor, blur: getComputedStyle(el).backdropFilter }))
    expect(ground.color).toMatch(/^rgb\(/)
    expect(ground.blur).toBe('none')
  })

  test('on a phone only the row of sections stays: the name, language and theme scroll away', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await scrollTo(page, '#about')
    const box = await stuck(page)
    expect(box.bottom).toBeGreaterThanOrEqual(44)
    expect(box.bottom).toBeLessThanOrEqual(47)
    for (const section of ['work', 'about', 'contact'] as const) await expect(nav(page).getByRole('link', { name: en.nav[section] })).toBeInViewport()
    await expect(nav(page).getByRole('link', { name: /Ikrar/ })).not.toBeInViewport()
  })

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
