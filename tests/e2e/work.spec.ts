import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

const SLUGS = [
  'pokja-ai-rag-assistant', 'sulo', 'nyc-311-data-mining',
  'smartfarm-tonasa', 'absa-financial-news', 'ecommerce-trust-simulation', 'chatbot-pustu',
  'self-driving-car-rl', 'dehazing-dcp-from-scratch', 'iconnet-opex-dashboard', 'iconnet-sales-dashboard',
  'cirebon-kuring-cafe', 'agent-hub',
]

test.describe('selected work', () => {
  for (const prefix of ['', '/id']) {
    test(`every project on the ${prefix || '/'} landing page leads to a case study that exists`, async ({ page, request }) => {
      await page.goto(prefix || '/')
      const section = page.locator('#work')
      for (const slug of SLUGS) {
        const href = `${prefix}/project/${slug}`
        await expect(section.locator(`a[href="${href}"]`).first(), slug).toBeVisible()
        expect((await request.get(href)).status(), href).toBe(200)
      }
    })
  }

  test('reads fully in Indonesian on the Indonesian page', async ({ page }) => {
    await page.goto('/id')
    const section = page.locator('#work')
    await expect(section.getByRole('heading', { level: 2 })).toHaveText(id.work.title)
    await expect(section).toContainText('Asisten akademik kampus')
    await expect(section).toContainText(id.work.allWork)
    await expect(section).not.toContainText(en.work.readCaseStudy)
    await expect(section).not.toContainText('Sensor readings become')
  })

  for (const width of [360, 1440] as const) {
    test(`at ${width}px every listed project is led by a drawing of the same size, and every name starts on the same line`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      const rows = page.locator('#work .work-row')
      await rows.last().scrollIntoViewIfNeeded()
      const glyphs = await rows.locator('svg[data-glyph]').evaluateAll((all) => all.map((svg) => { const box = svg.getBoundingClientRect(); return `${Math.round(box.width)}x${Math.round(box.height)}@${Math.round(box.left)}` }))
      expect(glyphs).toHaveLength(10)
      expect(new Set(glyphs).size).toBe(1)
      const names = await rows.locator('.work-row-name').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)))
      expect(new Set(names).size).toBe(1)
      // On a wide screen a drawing is at one unit per pixel, so its dots stay sharp.
      if (width >= 1024) expect(glyphs[0]).toMatch(/^146x90@/)
      // Under the pointer the row turns to ink; the drawing keeps its own ground and stays readable.
      const grounds = await rows.first().evaluate((row) => {
        const svg = row.querySelector('svg[data-glyph]')!
        return { row: getComputedStyle(row).backgroundColor, glyph: getComputedStyle(svg).backgroundColor }
      })
      expect(grounds.glyph).toMatch(/^rgb\(/)
    })
  }

  test('every figure is drawn in code: the section loads no raster image', async ({ page }) => {
    const images: string[] = []
    page.on('request', (request) => {
      if (request.resourceType() === 'image') images.push(request.url())
    })
    await page.goto('/')
    await page.locator('#work').scrollIntoViewIfNeeded()
    await expect(page.locator('#work figure')).toHaveCount(3)
    await expect(page.locator('#work img')).toHaveCount(0)
    expect(images.filter((url) => !/favicon|icon/.test(url))).toEqual([])
  })

  for (const [index, name] of [[0, 'pipeline'], [1, 'shared core'], [2, 'complaint graph']] as const) {
    test(`the ${name} figure is complete at rest and replays in steps under the pointer`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover; see the touch test')
      await page.goto('/')
      const entry = page.locator('#work article').nth(index)
      await entry.scrollIntoViewIfNeeded()
      const parts = entry.locator('[data-step]:visible')
      const opacities = () => parts.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))
      const animations = () => parts.evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName))
      await page.mouse.move(2, 2)
      await expect.poll(async () => new Set(await opacities()), { timeout: 3000 }).toEqual(new Set(['1']))
      expect(new Set(await animations())).toEqual(new Set(['none']))

      await entry.hover()
      expect(new Set(await animations())).toEqual(new Set(['step-replay']))
      const delays = await parts.evaluateAll((els) =>
        els.map((el) => [Number(el.getAttribute('data-step')), parseFloat(getComputedStyle(el).animationDelay)]),
      )
      for (const [step, delay] of delays) expect(delay).toBeCloseTo(step * 0.11, 2)
      await expect.poll(async () => new Set(await opacities()), { timeout: 3000 }).toEqual(new Set(['1']))

      await page.mouse.move(2, 2)
      await expect.poll(async () => new Set(await animations())).toEqual(new Set(['none']))
      expect(new Set(await opacities())).toEqual(new Set(['1']))
    })
  }

  test('a keyboard user replays a figure by focusing the entry link', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'no hardware keyboard on the phone profile')
    await page.goto('/')
    const entry = page.locator('#work article').nth(1)
    const part = entry.locator('[data-step]:visible').last()
    await entry.getByRole('heading', { level: 3 }).getByRole('link').focus()
    expect(await part.evaluate((el) => getComputedStyle(el).animationName)).toBe('step-replay')
    await expect.poll(() => part.evaluate((el) => getComputedStyle(el).opacity), { timeout: 3000 }).toBe('1')
  })

  test('a figure below the fold waits out of sight, then plays once as it scrolls into view', async ({ page }) => {
    await page.goto('/')
    const figure = page.locator('#work figure').nth(2)
    const part = figure.locator('[data-step]:visible').last()
    await expect(figure).toHaveAttribute('data-play', 'armed')
    expect(await figure.locator('[data-step]').last().evaluate((el) => getComputedStyle(el).opacity)).toBe('0')

    await figure.scrollIntoViewIfNeeded()
    await expect(figure).toHaveAttribute('data-play', 'entered')
    expect(await part.evaluate((el) => parseFloat(getComputedStyle(el).transitionDelay))).toBeGreaterThan(0.1)
    await expect.poll(() => part.evaluate((el) => getComputedStyle(el).opacity), { timeout: 3000 }).toBe('1')

    await page.evaluate(() => window.scrollTo(0, 0))
    await figure.scrollIntoViewIfNeeded()
    await expect(figure).toHaveAttribute('data-play', 'entered')
    expect(await part.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
  })

  test('on a touch screen every figure ends up complete once it is on screen', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'the phone profile only')
    await page.goto('/')
    const figures = page.locator('#work figure')
    await expect(figures).toHaveCount(3)
    for (let index = 0; index < 3; index += 1) {
      const figure = figures.nth(index)
      await figure.scrollIntoViewIfNeeded()
      const parts = figure.locator('[data-step]:visible')
      expect(await parts.count()).toBeGreaterThan(3)
      await expect
        .poll(async () => new Set(await parts.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))), { timeout: 3000 })
        .toEqual(new Set(['1']))
    }
  })

  for (const [width, layout] of [[390, 'narrow'], [768, 'wide'], [1440, 'wide']] as const) {
    test(`at ${width}px each drawing is the ${layout} one, at one unit per pixel, inside a frame that spans the column`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      const sizes = await page.locator('#work figure, #leadership figure').evaluateAll((figures) =>
        figures.flatMap((figure) => {
          const shown = [...figure.querySelectorAll('svg[data-layout]')].filter((svg) => svg.getClientRects().length > 0)
          return shown.map((svg) => {
            const sheet = svg.parentElement as HTMLElement
            return {
              layout: svg.getAttribute('data-layout'),
              drawn: Math.round(svg.getBoundingClientRect().width),
              units: (svg as SVGSVGElement).viewBox.baseVal.width,
              sheet: Math.round(sheet.getBoundingClientRect().width),
              column: Math.round(figure.getBoundingClientRect().width),
            }
          })
        }),
      )
      expect(sizes).toHaveLength(3)
      for (const size of sizes) {
        expect(size.layout).toBe(layout)
        expect(size.drawn).toBe(size.units)
        expect(size.sheet).toBe(size.column)
      }
    })
  }

  test('a list row inverts under the pointer and stays readable', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    const row = page.getByRole('list', { name: en.work.moreLabel }).getByRole('link').first()
    await row.hover()
    const colours = await row.evaluate((el) => {
      const style = getComputedStyle(el)
      return { background: style.backgroundColor, text: style.color }
    })
    expect(colours).toEqual({ background: 'rgb(237, 237, 234)', text: 'rgb(10, 10, 10)' })
  })

  for (const path of ['/', '/id']) {
    test(`${path} fits a small phone without sideways scrolling`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 })
      await page.goto(path)
      await page.locator('#work').scrollIntoViewIfNeeded()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
      const clipped = await page.locator('#work h3, #work .work-row-name').evaluateAll((els) =>
        els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
      )
      expect(clipped).toEqual([])
    })
  }
})

test.describe('selected work without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('still shows every project link and all three figures', async ({ page }) => {
    await page.goto('/')
    const section = page.locator('#work')
    for (const slug of SLUGS) await expect(section.locator(`a[href="/project/${slug}"]`).first(), slug).toBeVisible()
    const figures = section.locator('figure')
    await expect(figures).toHaveCount(3)
    for (let i = 0; i < 3; i += 1) {
      const box = await figures.nth(i).boundingBox()
      expect(box?.width ?? 0).toBeGreaterThan(200)
      expect(box?.height ?? 0).toBeGreaterThan(150)
    }
    const opacities = await section.locator('[data-step]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))
    expect(new Set(opacities), 'every stepped part is drawn without JavaScript').toEqual(new Set(['1']))
  })
})

test.describe('drawn figures with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('are complete from the start and replay with no stepping', async ({ page }, testInfo) => {
    await page.goto('/')
    const figure = page.locator('#work figure').nth(2)
    await expect(figure).toHaveAttribute('data-play', 'shown')
    expect(await figure.locator('[data-step]:visible').last().evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    const entry = page.locator('#work article').nth(2)
    await entry.hover()
    const delays = await entry.locator('[data-step]:visible').evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).animationDelay)))
    expect(Math.max(...delays)).toBeLessThanOrEqual(0.01)
  })
})
