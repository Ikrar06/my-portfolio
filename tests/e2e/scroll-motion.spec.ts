import { expect, test, type Page } from '@playwright/test'

const supported = (page: Page) => page.evaluate(() => CSS.supports('animation-timeline: view()'))

const scrollTo = async (page: Page, y: number) => {
  await page.evaluate((top) => window.scrollTo(0, top), y)
  await page.waitForTimeout(120)
}

const centre = async (page: Page, selector: string) => {
  await page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(150)
}

const maskOf = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).maskImage)

test.describe('scroll-driven motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    test.skip(!(await supported(page)), 'this browser has no scroll-driven animations; the page is simply static')
  })

  test('a figure resolves out of an ordered dither as it scrolls into view, and is whole once it is there', async ({ page }) => {
    const sheet = '#work [data-resolve]'
    expect(await maskOf(page, sheet)).toMatch(/^url\("data:image\/svg\+xml/)
    await centre(page, sheet)
    expect(await maskOf(page, sheet)).toBe('none')
  })

  test('the dither has finer steps in between: it is a held sequence, not a fade', async ({ page }) => {
    const sheet = page.locator('#work [data-resolve]').first()
    const seen = new Set<string>()
    const top = await sheet.evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
    const height = page.viewportSize()!.height
    for (let y = top - height; y <= top - height * 0.4; y += 12) {
      await page.evaluate((to) => window.scrollTo(0, to), y)
      seen.add(await sheet.evaluate((el) => getComputedStyle(el).maskImage))
    }
    expect(seen.size).toBeGreaterThanOrEqual(4)
    expect(await sheet.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
  })

  test('the rule under a section heading is drawn from the left in steps as the section arrives', async ({ page }) => {
    const scale = () =>
      page.locator('#experience h2').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el, '::after').transform).a)
    expect(await scale()).toBeLessThan(1)
    await centre(page, '#experience h2')
    expect(await scale()).toBe(1)
    expect(await page.locator('#experience h2').evaluate((el) => getComputedStyle(el, '::after').animationTimingFunction)).toMatch(/^steps\(/)
  })

  test('the rows of the work list arrive one at a time as the list scrolls in', async ({ page }) => {
    const rows = page.locator('#work .work-row')
    const opacities = () => rows.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))
    await page.locator('#work figure').nth(2).evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await page.waitForTimeout(150)
    const partway = await opacities()
    await centre(page, '#experience')
    expect(new Set(await opacities())).toEqual(new Set(['1']))
    expect(partway.every((value) => value === '0' || value === '1')).toBe(true)
  })

  test('on a laptop the system figure comes apart as the page scrolls away from the hero', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'on a touch screen the figure is already open')
    const y = (layer: string) =>
      page.locator(`.exploded [data-plate="${layer}"]`).evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)
    const spread = async () => (await y('data')) - (await y('product'))
    const closed = await spread()
    expect(closed).toBeLessThan(-200)
    await scrollTo(page, 600)
    expect(await spread()).toBe(0)
    await scrollTo(page, 0)
    expect(await spread()).toBe(closed)
  })

  test('a blue marker steps down the scale at the edge of the sheet with the reading position', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'the scale only shows where there is room beside the sheet')
    await page.setViewportSize({ width: 1600, height: 900 })
    const marker = page.locator('[data-sheet-scale] [data-marker]')
    await expect(page.locator('[data-sheet-scale]')).toBeVisible()
    await expect(page.locator('[data-sheet-scale]')).toHaveAttribute('aria-hidden', 'true')
    const top = () => marker.evaluate((el) => el.getBoundingClientRect().top)
    const start = await top()
    await scrollTo(page, await page.evaluate(() => (document.documentElement.scrollHeight - innerHeight) / 2))
    const middle = await top()
    await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight))
    const end = await top()
    expect(middle).toBeGreaterThan(start + 100)
    expect(end).toBeGreaterThan(middle + 100)
  })

  test('the scale stays out of the way on a narrow window', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(page.locator('[data-sheet-scale]')).toBeHidden()
  })

  test('images on a case study and in the archive resolve the same way', async ({ page }) => {
    await page.goto('/design')
    const cover = 'main [data-resolve]'
    await centre(page, cover)
    expect(await maskOf(page, cover)).toBe('none')
    await page.goto('/project/chatbot-pustu')
    await centre(page, '[data-cover][data-resolve]')
    expect(await maskOf(page, '[data-cover][data-resolve]')).toBe('none')
  })
})

test.describe('scroll-driven motion, for a person who asked for less motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('nothing is masked, drawn or moved by scrolling', async ({ page }) => {
    await page.goto('/')
    expect(await maskOf(page, '#work [data-resolve]')).toBe('none')
    expect(await page.locator('#experience h2').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el, '::after').transform).a)).toBe(1)
    expect(new Set(await page.locator('#work .work-row').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)))).toEqual(new Set(['1']))
  })
})

test.describe('scroll-driven motion without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('is the same: it is CSS alone, and every row of the work list is there once it has scrolled in', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.waitForTimeout(250)
    const rows = await page.locator('#work .work-row').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))
    expect(rows.length).toBe(10)
    expect(new Set(rows)).toEqual(new Set(['1']))
  })
})
