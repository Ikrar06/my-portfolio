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
    test(`the ${name} figure plays in steps under the pointer`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover; see the touch test')
      await page.goto('/')
      const entry = page.locator('#work article').nth(index)
      await entry.scrollIntoViewIfNeeded()
      const parts = entry.locator('[data-step]')
      const opacities = () => parts.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))
      expect(new Set(await opacities())).toEqual(new Set(['0']))

      await entry.hover()
      await expect.poll(async () => new Set(await opacities()), { timeout: 3000 }).toEqual(new Set(['1']))
      const delays = await parts.evaluateAll((els) =>
        els.map((el) => [Number(el.getAttribute('data-step')), parseFloat(getComputedStyle(el).transitionDelay)]),
      )
      for (const [step, delay] of delays) expect(delay).toBeCloseTo(step * 0.11, 2)

      await page.mouse.move(2, 2)
      await expect.poll(async () => new Set(await opacities()), { timeout: 1000 }).toEqual(new Set(['0']))
    })
  }

  test('a keyboard user plays a figure by focusing the entry link', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'no hardware keyboard on the phone profile')
    await page.goto('/')
    const entry = page.locator('#work article').nth(1)
    const part = entry.locator('[data-step]').last()
    expect(await part.evaluate((el) => getComputedStyle(el).opacity)).toBe('0')
    await entry.getByRole('heading', { level: 3 }).getByRole('link').focus()
    await expect.poll(() => part.evaluate((el) => getComputedStyle(el).opacity), { timeout: 3000 }).toBe('1')
  })

  test('on a touch screen every figure is shown complete', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'the phone profile only')
    await page.goto('/')
    await page.locator('#work').scrollIntoViewIfNeeded()
    const opacities = await page.locator('#work [data-step]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))
    expect(opacities.length).toBeGreaterThan(20)
    expect(new Set(opacities)).toEqual(new Set(['1']))
  })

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
  })
})

test.describe('drawn figures with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('show all their parts at once, with no stepping', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    const entry = page.locator('#work article').nth(2)
    await entry.hover()
    const delays = await entry.locator('[data-step]').evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).transitionDelay)))
    expect(Math.max(...delays)).toBeLessThanOrEqual(0.01)
  })
})
