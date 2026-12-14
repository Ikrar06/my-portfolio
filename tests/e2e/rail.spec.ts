import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'

const NAMES = [en.cells.intro, en.work.title, en.experience.title, en.about.title, en.leadership.title, en.contact.title]
const rail = (page: Page) => page.getByRole('navigation', { name: en.cells.label })
const readSection = async (page: Page, id: string) => {
  await page.locator(`#${id}`).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 60))
}

/** What each marker shows: its number, a star, eyes, or nothing. */
const shown = (page: Page) =>
  rail(page)
    .locator('a svg')
    .evaluateAll((marks) => marks.map((svg) => (svg.querySelector('text') ? svg.querySelector('text')!.textContent : svg.querySelector('.sel-star') ? '*' : svg.querySelector('.sel-lids') ? 'eyes' : '')))

test.describe('the rail of section markers', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  test('runs the section that is reached, then gives it eyes, and leaves numbers behind', async ({ page }) => {
    await page.goto('/')
    await expect.poll(() => shown(page), { timeout: 5000 }).toEqual(['eyes', '', '', '', '', ''])
    await readSection(page, 'work')
    await expect.poll(() => shown(page), { intervals: [50] }).toEqual(['1', '*', '', '', '', ''])
    await expect.poll(() => shown(page), { timeout: 4000 }).toEqual(['1', 'eyes', '', '', '', ''])
    await readSection(page, 'contact')
    await expect.poll(() => shown(page), { timeout: 5000 }).toEqual(['1', '2', '3', '4', '5', 'eyes'])
    await readSection(page, 'experience')
    await expect.poll(() => shown(page), { timeout: 4000 }).toEqual(['1', '2', 'eyes', '4', '5', '6'])
    await expect(rail(page).locator('[aria-current="location"]')).toHaveText(en.experience.title)
  })

  test('a marker leads to its section, smoothly, by the address', async ({ page }) => {
    await page.goto('/')
    const links = rail(page).getByRole('link')
    await expect(links).toHaveText(NAMES)
    await links.nth(3).click()
    const early = await page.evaluate(() => window.scrollY)
    await expect(page).toHaveURL(/#about$/)
    const target = await page.locator('#about').evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 56)
    expect(early).toBeLessThan(target - 100)
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeCloseTo(target, -1)
    await page.goBack()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('its name shows under the pointer and under the keyboard', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    const link = rail(page).getByRole('link').nth(2)
    const opacity = () => link.locator('.cell-name').evaluate((el) => getComputedStyle(el).opacity)
    expect(await opacity()).toBe('0')
    await link.hover()
    await expect.poll(opacity).toBe('1')
    await page.mouse.move(700, 450)
    await expect.poll(opacity).toBe('0')
    await link.evaluate((el: HTMLElement) => el.focus({ focusVisible: true } as FocusOptions))
    await expect.poll(opacity).toBe('1')
  })

  test('each marker takes the colours of the block under it', async ({ page }) => {
    await page.goto('/')
    const grounds = () => rail(page).getByRole('link').evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('data-ground')))])
    await expect.poll(grounds).toEqual(['page'])
    for (const [id, ground] of [['experience', 'contrast'], ['about', 'page'], ['leadership', 'raised'], ['contact', 'signal']] as const) {
      await readSection(page, id)
      await expect.poll(grounds, id).toEqual([ground])
    }
    const bracket = await rail(page).locator('[aria-current] svg path').first().evaluate((el) => getComputedStyle(el).stroke)
    expect(bracket).toBe('rgb(14, 14, 14)')
  })

  test('stands in the side padding, clear of the content, with room to press', async ({ page }) => {
    for (const width of [1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      const box = await rail(page).boundingBox()
      const content = await page.locator('#intro h1').boundingBox()
      expect(box!.x, `${width}`).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width, `${width}`).toBeLessThanOrEqual(content!.x)
      const link = await rail(page).getByRole('link').first().boundingBox()
      expect(Math.min(link!.width, link!.height)).toBeGreaterThanOrEqual(44)
    }
  })

  test('on a narrower screen the marker stands beside each title instead', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    await expect(rail(page)).toBeHidden()
    const marks = page.locator('main section .section-title').locator('xpath=preceding-sibling::span//*[local-name()="svg"]')
    await expect(marks).toHaveCount(5)
    await expect(marks.first()).toBeVisible()
    await readSection(page, 'work')
    await expect(marks.first().locator('.sel-lids')).toBeVisible({ timeout: 4000 })
  })

  test('only the landing page has one', async ({ page }) => {
    await page.goto('/project')
    await expect(rail(page)).toHaveCount(0)
  })

  test.describe('for a person who asked for less motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('no star runs, the jump is instant, and no edge follows the scroll', async ({ page }) => {
      await page.goto('/')
      await rail(page).getByRole('link').nth(4).click()
      const target = await page.locator('#leadership').evaluate((el) => Math.round(el.getBoundingClientRect().top))
      expect(target).toBeLessThanOrEqual(57)
      await expect.poll(() => shown(page), { intervals: [20] }).toEqual(['1', '2', '3', '4', 'eyes', ''])
      const edge = await page.locator('#contact').evaluate((el) => ({ name: getComputedStyle(el).animationName, clip: getComputedStyle(el).clipPath }))
      expect(edge).toEqual({ name: 'none', clip: 'inset(0px round 28px 28px 0px 0px)' })
    })
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('it is still the way to every section', async ({ page }) => {
      await page.goto('/')
      await expect(rail(page).getByRole('link')).toHaveText(NAMES)
      await rail(page).getByRole('link').nth(5).click()
      await expect(page.locator('#contact')).toBeInViewport()
    })
  })
})

test.describe('one block slides over the one before it', () => {
  test('its edge is round as it rises and straight once it has reached the top', async ({ page }) => {
    await page.goto('/')
    test.skip(!(await page.evaluate(() => CSS.supports('animation-timeline: view()'))), 'no scroll-driven animations: the edge stays round')
    const radius = () => page.locator('#experience').evaluate((el) => Math.round(parseFloat(getComputedStyle(el).clipPath.match(/round ([\d.]+)px/)?.[1] ?? '0')))
    const put = (share: number) => page.locator('#experience').evaluate((el, s) => window.scrollTo(0, (el as HTMLElement).offsetTop - innerHeight * s), share)
    await put(0.95)
    await expect.poll(radius).toBeGreaterThan(20)
    await put(0.5)
    await expect.poll(async () => Math.abs((await radius()) - 14)).toBeLessThan(6)
    await put(0)
    await expect.poll(radius).toBe(0)
  })
})
