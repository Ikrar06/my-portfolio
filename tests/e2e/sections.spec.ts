import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

test.describe('landing sections', () => {
  test('come in the planned order', async ({ page }) => {
    await page.goto('/')
    const ids = await page.locator('main section[id]').evaluateAll((sections) => sections.map((section) => section.id))
    expect(ids).toEqual(['intro', 'work', 'experience', 'about', 'leadership', 'contact'])
  })

  for (const [path, messages] of [['/', en], ['/id', id]] as const) {
    test(`${path} names every section in its own language`, async ({ page }) => {
      await page.goto(path)
      for (const title of [messages.work.title, messages.experience.title, messages.about.title, messages.leadership.title, messages.contact.title]) {
        await expect(page.getByRole('heading', { level: 2, name: title, exact: true })).toBeVisible()
      }
    })

    test(`${path} fits a small phone from top to bottom`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 })
      await page.goto(path)
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    })
  }

  for (const path of ['/', '/id'] as const) {
    for (const width of [360, 1440] as const) {
      test(`${path} cuts off no label in any drawn figure at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
      await page.evaluate(() => document.fonts.ready)
      // Every label must sit inside its drawing with a little air, in whichever language is longer.
      const cutOff = await page.evaluate(() => {
        const MARGIN = 8
        return [...document.querySelectorAll<SVGSVGElement>('svg:not(.section-mark svg):not(.scene svg)')].flatMap((svg) => {
          const frame = svg.viewBox.baseVal
          // A figure carries a wide and a narrow drawing; only the one on screen can be measured.
          if (frame.width === 0 || svg.getClientRects().length === 0) return []
          return [...svg.querySelectorAll('text')].flatMap((label) => {
            const box = label.getBBox()
            const inside =
              box.x >= frame.x + MARGIN &&
              box.y >= frame.y + MARGIN &&
              box.x + box.width <= frame.x + frame.width - MARGIN &&
              box.y + box.height <= frame.y + frame.height - MARGIN
            return inside ? [] : [`"${label.textContent}" spans ${Math.round(box.x)} to ${Math.round(box.x + box.width)} of ${frame.width}`]
          })
        })
      })
        expect(cutOff).toEqual([])
      })
    }
  }

  test('on a laptop the growth figure fills its sheet: the bars take most of the width and height', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await page.locator('#leadership figure').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const shape = await page.locator('#leadership svg[data-layout="wide"]').evaluate((svg) => {
      const frame = (svg.parentElement as HTMLElement).getBoundingClientRect()
      const bars = [...svg.querySelectorAll('[data-bar]')].map((bar) => bar.getBoundingClientRect())
      const left = Math.min(...bars.map((bar) => bar.left))
      const right = Math.max(...bars.map((bar) => bar.right))
      const tallest = Math.max(...bars.map((bar) => bar.height))
      return { width: (right - left) / frame.width, height: tallest / frame.height, leftGap: left - frame.left, frameHeight: frame.height }
    })
    expect(shape.width).toBeGreaterThan(0.43)
    expect(shape.height).toBeGreaterThan(0.6)
    expect(shape.frameHeight).toBeGreaterThan(420)
  })

  test('the About link in the nav lands on the About section', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('navigation', { name: en.nav.label }).getByRole('link', { name: en.nav.about }).click()
    await expect(page).toHaveURL(/#about$/)
    await expect(page.locator('#about')).toBeInViewport()
  })

  test('the current role is the first and says where it is', async ({ page }) => {
    await page.goto('/')
    const first = page.locator('#experience ol > li').first()
    await expect(first).toContainText('Pokja AI, LTDKA Universitas Hasanuddin')
    await expect(first).toContainText('Feb 2026 – Present')
    await expect(first.getByRole('link', { name: 'Academic assistant' })).toHaveAttribute('href', '/project/pokja-ai-rag-assistant')
    // The institute is a link out to its own site, and looks like one.
    const institute = first.getByRole('link', { name: 'Pokja AI, LTDKA Universitas Hasanuddin' })
    await expect(institute).toHaveAttribute('href', 'https://ltdka.unhas.ac.id')
    await expect(institute).toHaveAttribute('target', '_blank')
    expect(await institute.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('underline')
  })

  test('experience links lead to case studies that exist', async ({ page, request }) => {
    await page.goto('/id')
    // Links that stay on the site lead to case studies; the three that leave it name each organisation.
    const hrefs = await page.locator('#experience a:not([target])').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    expect(hrefs).toHaveLength(4)
    for (const href of hrefs) expect((await request.get(href ?? '')).status(), href ?? '').toBe(200)
    const out = await page.locator('#experience a[target="_blank"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    expect(out).toEqual(['https://ltdka.unhas.ac.id', 'https://www.instagram.com/iconnet.sulawesi/', 'https://www.instagram.com/cirebonkuring_caferesto/'])
  })

  test('the design archive link leads to the archive in the page language', async ({ page }) => {
    await page.goto('/id')
    await page.locator('#leadership').getByRole('link', { name: id.leadership.archive }).click()
    await expect(page).toHaveURL(/\/id\/design$/)
  })

  test('the growth figure lifts the growth off the taller bar under the pointer and rules the old level across both', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    const scope = page.locator('#leadership [data-figure-scope]')
    await scope.scrollIntoViewIfNeeded()
    await page.mouse.move(2, 2)
    // The wide drawing is the one on a laptop; the level is a line with no height, so it is not picked by visibility.
    const slab = scope.locator('svg[data-layout="wide"] [data-growth]')
    const level = scope.locator('svg[data-layout="wide"] [data-level]')
    const lift = () => slab.evaluate((el) => Math.round(new DOMMatrixReadOnly(getComputedStyle(el).transform).m42))
    const ruled = () => level.evaluate((el) => Number(new DOMMatrixReadOnly(getComputedStyle(el).transform).a.toFixed(2)))
    await expect.poll(lift, { timeout: 5000 }).toBe(0)
    expect(await ruled()).toBe(0)
    await scope.hover()
    await expect.poll(lift, { timeout: 3000 }).toBe(-18)
    await expect.poll(ruled, { timeout: 3000 }).toBe(1)
    await page.mouse.move(2, 2)
    await expect.poll(lift, { timeout: 3000 }).toBe(0)
  })

})
