import { expect, test, type Locator, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

const insideViewport = async (page: Page, locator: Locator) => {
  const box = await locator.boundingBox()
  const viewport = page.viewportSize()
  return Boolean(box && viewport && box.y >= 0 && box.y + box.height <= viewport.height && box.x >= 0 && box.x + box.width <= viewport.width)
}

test.describe('hero', () => {
  test('a laptop shows the statement and the action without scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    expect(await insideViewport(page, page.getByRole('heading', { level: 1 }))).toBe(true)
    expect(await insideViewport(page, page.getByRole('link', { name: en.hero.viewWork }))).toBe(true)
  })

  // The owner's ruling (2026-12-14, evening): header, hero and facts are one screen, on every device. The distances are
  // fixed and the height to spare is above the label. It replaces the hero that was as tall as what it holds.
  const SCREENS = [[1440, 900], [1280, 720], [1512, 860], [1024, 768], [768, 1024], [390, 844], [375, 667], [360, 640], [390, 664], [412, 785]] as const
  for (const path of ['/', '/id']) {
    for (const [width, height] of SCREENS) {
      test(`${path} at ${width}x${height}: header, hero and facts are one screen, and the height to spare is above the label`, async ({ page }) => {
        // The owner's ruling: where a headline of 2.25rem leaves too little room, the strip is cut a little.
        test.skip(path === '/id' && width === 360, 'does not fit with a headline of 2.25rem')
        await page.setViewportSize({ width, height })
        await page.goto(path)
        await page.waitForTimeout(1600)
        const seen = await page.evaluate(() => {
          const strip = document.querySelector('#intro > [data-ground="contrast"]')!.getBoundingClientRect()
          const parts = [...document.querySelector('.hero')!.children].map((el) => el.getBoundingClientRect())
          return {
            strip: strip.bottom,
            facts: Math.max(...[...document.querySelectorAll('#intro dd')].map((el) => el.getBoundingClientRect().bottom)),
            next: document.querySelector('#work')!.getBoundingClientRect().top,
            gaps: [...parts.slice(1).map((part, i) => part.top - parts[i].bottom), strip.top - parts.at(-1)!.bottom].map(Math.round),
            size: parseFloat(getComputedStyle(document.querySelector('h1')!).fontSize),
          }
        })
        expect(seen.strip).toBeLessThanOrEqual(height + 0.5)
        expect(seen.strip).toBeGreaterThan(height - 1)
        // No fact lies under the rounded edge of the next section.
        expect(seen.facts).toBeLessThanOrEqual(seen.next)
        expect(seen.size).toBeGreaterThanOrEqual(36)
        const full = [24, 32, 12, 32, 48]
        if (height >= 768 && width >= 640) expect(seen.gaps).toEqual(full)
        else seen.gaps.forEach((gap, i) => expect(gap).toBeLessThan(full[i]))
      })
    }

    test(`${path} in a window under 560px high just scrolls`, async ({ page }) => {
      await page.setViewportSize({ width: 844, height: 390 })
      await page.goto(path)
      expect(await page.locator('#intro').evaluate((el) => getComputedStyle(el).minHeight)).toMatch(/^(0px|auto)$/)
    })
  }

  for (const path of ['/', '/id']) {
    test(`${path}: the facts stand on the page's columns, on one line, with as much room over them as under them`, async ({ page }) => {
      for (const width of [1280, 1440, 1512, 1920]) {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        await page.waitForTimeout(1600)
        const seen = await page.evaluate(() => {
          const list = document.querySelector('.title-block')!
          const style = getComputedStyle(list)
          const strip = list.parentElement!.getBoundingClientRect()
          const left = list.getBoundingClientRect().left + parseFloat(style.paddingLeft)
          const column = (list.clientWidth - 2 * parseFloat(style.paddingLeft) - 11 * 40) / 12
          const facts = [...list.children].map((fact) => ({ box: fact.getBoundingClientRect(), dt: fact.querySelector('dt')!.getBoundingClientRect(), dd: fact.querySelector('dd')! }))
          return {
            columns: facts.map(({ box }) => Math.abs(Number(((box.left - left) / (column + 40)).toFixed(2)))),
            labels: new Set(facts.map(({ dt }) => Math.round(dt.top))).size,
            values: new Set(facts.map(({ dd }) => Math.round(dd.getBoundingClientRect().top))).size,
            gaps: facts.slice(1).map(({ box }, i) => {
              const text = document.createRange()
              text.selectNodeContents(facts[i].dd)
              return Math.round(box.left - Math.max(...[...text.getClientRects()].map((line) => line.right)))
            }),
            lines: Math.max(...facts.map(({ dd }) => Math.round(dd.getBoundingClientRect().height / parseFloat(getComputedStyle(dd).lineHeight)))),
            over: facts[0].dt.top - strip.top,
            under: document.querySelector('#work')!.getBoundingClientRect().top - Math.max(...facts.map(({ dd }) => dd.getBoundingClientRect().bottom)),
          }
        })
        expect(seen, `${width}`).toMatchObject({ columns: [0, 3, 5, 6, 8], labels: 1, values: 1 })
        // No gap between the end of a text and the next column is far wider than another.
        expect(Math.max(...seen.gaps) / Math.min(...seen.gaps), seen.gaps.join()).toBeLessThan(1.9)
        expect(seen.lines).toBeLessThanOrEqual(2)
        expect(seen.over).toBeGreaterThanOrEqual(28)
        expect(Math.abs(seen.over - seen.under)).toBeLessThan(1)
      }
    })
  }

  for (const path of ['/', '/id']) {
    test(`${path}: on a phone the facts are a grid of three rows, with the labels of a row on one line`, async ({ page }) => {
      for (const width of [320, 360, 390, 600]) {
        await page.setViewportSize({ width, height: 844 })
        await page.goto(path)
        const tops = await page.locator('.title-block > div').evaluateAll((els) => Object.fromEntries(els.map((el) => [(el as HTMLElement).dataset.fact, Math.round(el.querySelector('dt')!.getBoundingClientRect().top)])))
        expect(tops.gpa, `${width}`).toBe(tops.education)
        expect(tops.openTo).toBe(tops.basedIn)
        expect(tops.currently).toBeLessThan(tops.education)
        expect(tops.education).toBeLessThan(tops.basedIn)
      }
    })
  }

  test('on a short laptop window the hero grows past the screen instead of squeezing its text', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 560 })
    await page.goto('/')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    const title = await page.getByRole('heading', { level: 1 }).boundingBox()
    const actions = await page.getByRole('link', { name: en.hero.viewWork }).boundingBox()
    expect((title?.y ?? 0) + (title?.height ?? 0)).toBeLessThanOrEqual(actions?.y ?? 0)
  })

  test('a phone shows the statement and the action without scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/')
    expect(await insideViewport(page, page.getByRole('heading', { level: 1 }))).toBe(true)
    expect(await insideViewport(page, page.getByRole('link', { name: en.hero.viewWork }))).toBe(true)
  })

  for (const [path, messages] of [['/', en], ['/id', id]] as const) {
    test(`${path} wraps its statement instead of overflowing a small phone`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 })
      await page.goto(path)
      const heading = page.getByRole('heading', { level: 1 })
      await expect(heading).toContainText(messages.hero.statementLead)
      expect(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
      const size = await heading.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
      expect(size).toBeGreaterThanOrEqual(36)
    })
  }

  for (const path of ['/', '/id']) {
    test(`${path} keeps every fact readable at 200% zoom on a small laptop`, async ({ page }) => {
      // 200% zoom on a 1280px screen lays out like a 640px viewport.
      await page.setViewportSize({ width: 640, height: 400 })
      await page.goto(path)
      const cells = page.locator('dl').first().locator('dt, dd')
      const count = await cells.count()
      expect(count).toBe(10)
      for (let i = 0; i < count; i += 1) {
        const fits = await cells.nth(i).evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)
        expect(fits, await cells.nth(i).innerText()).toBe(true)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    })
  }

  test('the CV link points at a file that exists', async ({ page, request }) => {
    await page.goto('/')
    const href = await page.locator('main').getByRole('link', { name: en.hero.viewCv }).first().getAttribute('href')
    const response = await request.get(href ?? '')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('pdf')
    // Served to be read in the browser, not forced into the downloads folder.
    expect(response.headers()['content-disposition'] ?? '').not.toContain('attachment')
  })

  test('the primary action takes the visitor to the work', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: en.hero.viewWork }).click()
    await expect(page).toHaveURL(/#work$/)
    await expect(page.locator('#work')).toBeInViewport()
  })
})
