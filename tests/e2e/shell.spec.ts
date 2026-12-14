import { expect, test } from '@playwright/test'
import { nextControl } from './keys'

const noSidewaysScroll = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)

test.describe('site shell', () => {
  for (const path of ['/', '/id']) {
    for (const width of [360, 768, 1440]) {
      test(`${path} fits ${width}px without sideways scrolling`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto(path)
        expect(await noSidewaysScroll(page)).toBe(true)
      })
    }
  }

  test('the nav is one row on a wide screen and at most two on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const wide = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
    expect(wide?.height ?? 999).toBeLessThanOrEqual(72)
    await page.setViewportSize({ width: 360, height: 740 })
    const narrow = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
    expect(narrow?.height ?? 999).toBeLessThanOrEqual(120)
  })

  test('every nav control is at least 44 by 44 pixels', async ({ page }) => {
    await page.goto('/')
    const controls = page.getByRole('navigation', { name: 'Main' }).locator('a, button')
    const count = await controls.count()
    expect(count).toBe(6)
    for (let i = 0; i < count; i += 1) {
      const box = await controls.nth(i).boundingBox()
      const label = await controls.nth(i).innerText()
      expect(box?.width ?? 0, label).toBeGreaterThanOrEqual(44)
      expect(box?.height ?? 0, label).toBeGreaterThanOrEqual(44)
    }
  })

  test('the focus ring on every control in the header stays inside the header', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'no hardware keyboard on the phone profile')
    await page.goto('/')
    const header = await page.locator('header').boundingBox()
    const controls = await page.locator('header a, header button').count()
    await page.keyboard.press(nextControl(page))
    for (let index = 0; index < controls; index += 1) {
      await page.keyboard.press(nextControl(page))
      const ring = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement
        const style = getComputedStyle(element)
        const reach = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth)
        const box = element.getBoundingClientRect()
        return { inHeader: Boolean(element.closest('header')), top: box.top - reach, bottom: box.bottom + reach }
      })
      expect(ring.inHeader, `control ${index}`).toBe(true)
      expect(ring.top, `control ${index} ring top`).toBeGreaterThanOrEqual(0)
      expect(ring.bottom, `control ${index} ring bottom`).toBeLessThanOrEqual((header?.y ?? 0) + (header?.height ?? 0))
    }
  })

  test('keyboard focus is clearly ringed', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'no hardware keyboard on the phone profile')
    await page.goto('/')
    await page.keyboard.press(nextControl(page))
    await page.keyboard.press(nextControl(page))
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement as Element)
      return { width: parseFloat(style.outlineWidth), style: style.outlineStyle }
    })
    expect(outline.style).toBe('solid')
    expect(outline.width).toBeGreaterThanOrEqual(2)
  })

  test('the footer is thin, on ink in both themes, and nothing in it is wider than the window', async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 800 })
        await page.goto('/')
        const footer = page.locator('.site-footer')
        await footer.scrollIntoViewIfNeeded()
        await expect(footer).toHaveCSS('background-color', 'rgb(14, 14, 14)')
        expect((await footer.boundingBox())!.height, `at ${width}px`).toBeLessThan(width < 1024 ? 480 : 240)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
      }
    }
  })

  test('nothing in the footer is transparent', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(600)
    const faint = await page.locator('footer *').evaluateAll((els) => els.filter((el) => parseFloat(getComputedStyle(el).opacity) < 1).length)
    expect(faint).toBe(0)
  })

  test('the site icon is Sel, as a vector, in signal on ink', async ({ page, request }) => {
    await page.goto('/')
    const href = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href')
    expect(href).toBeTruthy()
    const response = await request.get(href ?? '')
    expect(response.status()).toBe(200)
    const svg = await response.text()
    expect(svg).toContain('fill="#0E0E0E"')
    expect(svg).toContain('stroke="#FF5A1F"')
    expect(svg).toBe(await (await request.get('/brand/favicon.svg')).text())
  })

  test('browser surfaces are themed from the tokens', async ({ page }) => {
    await page.goto('/')
    const themed = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement)
      return { caret: root.caretColor, scrollbar: root.scrollbarColor }
    })
    expect(themed.caret).toBe('rgb(255, 90, 31)')
    expect(themed.scrollbar).not.toBe('auto')
  })
})
