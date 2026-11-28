import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'

const BEAT = 0.07

const plotted = (page: Page) =>
  page.locator('[data-plot]').evaluateAll((parts) =>
    parts.map((part) => {
      const style = getComputedStyle(part)
      // A plate of the system figure also carries a second, scroll-driven animation; the entrance is the first.
      return { beat: Number(part.getAttribute('data-plot')), name: style.animationName.split(',')[0].trim(), delay: parseFloat(style.animationDelay), opacity: style.opacity }
    }),
  )

test.describe('the sheet plots itself when the page opens', () => {
  test('each part arrives on its own held beat, and the first line of the statement never waits', async ({ page }) => {
    await page.goto('/')
    const parts = await plotted(page)
    expect(parts.length).toBeGreaterThanOrEqual(14)
    for (const part of parts) {
      expect(part.name).toBe('plot-in')
      expect(part.delay).toBeCloseTo(part.beat * BEAT, 2)
    }
    const lead = page.locator('h1 > span.block').first()
    expect(await lead.evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    expect(await lead.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
    await expect.poll(async () => new Set((await plotted(page)).map((part) => part.opacity)), { timeout: 3000 }).toEqual(new Set(['1']))
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('everything still arrives: the entrance is CSS alone', async ({ page }) => {
      await page.goto('/')
      await expect.poll(async () => new Set((await plotted(page)).map((part) => part.opacity)), { timeout: 3000 }).toEqual(new Set(['1']))
    })
  })

  test.describe('for a person who asked for less motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('the whole sheet is there at once', async ({ page }) => {
      await page.goto('/')
      const parts = await plotted(page)
      expect(Math.max(...parts.map((part) => part.delay))).toBeLessThanOrEqual(0.01)
      await expect.poll(async () => new Set((await plotted(page)).map((part) => part.opacity))).toEqual(new Set(['1']))
    })
  })
})

test.describe('feedback', () => {
  test('an action changes colour at once', async ({ page }) => {
    await page.goto('/')
    const duration = await page.getByRole('link', { name: en.hero.viewWork }).evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))
    expect(duration).toBe(0)
  })

  test('the arrow of a case-study link steps forward under the pointer and the link itself stays put', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    const link = page.locator('#work article').first().getByRole('link', { name: new RegExp(en.work.readCaseStudy) })
    // Bring it to the middle of the screen, where its own scroll-in has finished.
    await link.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(150)
    const arrow = link.locator('svg')
    const shift = () => arrow.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)
    const before = await link.boundingBox()
    expect(await shift()).toBe(0)
    expect(await arrow.evaluate((el) => getComputedStyle(el).transitionTimingFunction)).toMatch(/^steps\(/)
    await link.hover()
    await expect.poll(shift, { timeout: 2000 }).toBe(4)
    expect(await link.boundingBox()).toEqual(before)
  })

  test('the send button ticks while a message is on its way, then the check is drawn', async ({ page }) => {
    let release: () => void = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route('**/api/contact', async (route) => {
      await held
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) })
    })
    await page.goto('/#contact')
    const form = page.locator('#contact form')
    await form.getByLabel(en.contact.form.name).fill('Ada Lovelace')
    await form.getByLabel(en.contact.form.email).fill('ada@example.com')
    await form.getByLabel(en.contact.form.message).fill('Hello, I would like to talk about a role.')
    await form.getByRole('button', { name: en.contact.form.send }).click()
    const tick = form.locator('[data-sending-ticks] > *').first()
    await expect(tick).toBeVisible()
    expect(await tick.evaluate((el) => getComputedStyle(el).animationName)).toBe('send-tick')
    release()
    await expect(form.getByRole('status')).toHaveText(en.contact.form.sent)
    await expect(form.locator('[data-sending-ticks]')).toHaveCount(0)
    const cell = form.locator('[data-marker="done"] rect').last()
    expect(await cell.evaluate((el) => getComputedStyle(el).animationName)).toBe('plot-in')
    await expect.poll(() => cell.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
  })
})

test.describe('the footer wordmark', () => {
  const field = (page: Page) => page.locator('footer .wordmark-field')
  const clip = (page: Page) => page.locator('footer [data-wordmark]').evaluate((el) => getComputedStyle(el).clipPath)

  test('waits out of sight, then prints itself row by row when it scrolls into view', async ({ page }) => {
    await page.goto('/')
    await expect(field(page)).toHaveAttribute('data-play', 'armed')
    expect(await clip(page)).toMatch(/inset\(0(px)? 0(px)? 100%/)
    await page.locator('footer').scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(field(page)).toHaveAttribute('data-play', 'entered')
    const animation = await page.locator('footer [data-wordmark]').evaluate((el) => {
      const style = getComputedStyle(el)
      return { name: style.animationName, timing: style.animationTimingFunction }
    })
    expect(animation.name).toBe('print-rows')
    expect(animation.timing).toMatch(/^steps\(/)
    await expect.poll(() => clip(page), { timeout: 3000 }).toMatch(/^inset\(0(px|%)?( 0(px|%)?){0,3}\)$|^none$/)
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('is simply there', async ({ page }) => {
      await page.goto('/')
      expect(await clip(page)).toBe('none')
    })
  })
})
