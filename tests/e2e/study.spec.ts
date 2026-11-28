import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

const slugsOf = (kind: 'projects' | 'design') =>
  fs.readdirSync(path.join(process.cwd(), 'content', 'en', kind)).map((file) => {
    const source = fs.readFileSync(path.join(process.cwd(), 'content', 'en', kind, file), 'utf8')
    return source.match(/^slug:\s*"?([^"\n]+)"?/m)?.[1] ?? file.replace(/\.mdx$/, '')
  })

const STUDIES = [...slugsOf('projects').map((slug) => `/project/${slug}`), ...slugsOf('design').map((slug) => `/design/${slug}`)]

const noSidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)

/** Lazy images load as they near the viewport: read the page top to bottom first. */
async function readThrough(page: Page) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let top = 0; top < total; top += 600) {
    await page.evaluate((y) => window.scrollTo(0, y), top)
    await page.waitForTimeout(60)
  }
  await page.waitForFunction(() => [...document.images].every((image) => image.complete), undefined, { timeout: 20_000 })
}

test.describe('case studies', () => {
  test('every study has one top-level heading, no broken image and no sideways scroll on a small phone', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 360, height: 740 })
    expect(STUDIES.length).toBe(22)
    for (const study of STUDIES) {
      await page.goto(study)
      await expect(page.getByRole('heading', { level: 1 }), study).toHaveCount(1)
      await readThrough(page)
      const broken = await page.evaluate(() => [...document.images].filter((image) => image.naturalWidth === 0).map((image) => image.currentSrc || image.src))
      expect(broken, study).toEqual([])
      expect(await noSidewaysScroll(page), study).toBe(true)
    }
  })

  test('the table of contents stands beside the text on a laptop and above it on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    const toc = page.getByRole('navigation', { name: en.study.toc })
    const firstSection = page.locator('.prose h2').first()
    const wide = { toc: await toc.boundingBox(), text: await firstSection.boundingBox() }
    expect((wide.toc?.x ?? 0) + (wide.toc?.width ?? 0)).toBeLessThanOrEqual(wide.text?.x ?? 0)

    await page.setViewportSize({ width: 390, height: 844 })
    const narrow = { toc: await toc.boundingBox(), text: await firstSection.boundingBox() }
    expect((narrow.toc?.y ?? 0) + (narrow.toc?.height ?? 0)).toBeLessThanOrEqual(narrow.text?.y ?? 0)
  })

  test('a table-of-contents link lands on its section and stays in view while reading on a laptop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    const toc = page.getByRole('navigation', { name: en.study.toc })
    await toc.getByRole('link', { name: 'The result' }).click()
    await expect(page).toHaveURL(/#the-result$/)
    await expect(page.locator('#the-result')).toBeInViewport()
    await expect(toc).toBeInViewport()
  })

  test('the facts are a ruled row on a laptop and never overflow on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    const tops = await page.locator('[data-fact]').evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(1)
    await page.setViewportSize({ width: 360, height: 740 })
    expect(await noSidewaysScroll(page)).toBe(true)
  })

  test('on the Indonesian site an untranslated study says so in Indonesian and labels itself in Indonesian', async ({ page }) => {
    await page.goto('/id/project/sulo')
    await expect(page.getByRole('note')).toHaveText(id.fallback.notice)
    await expect(page.getByRole('link', { name: id.study.back.project })).toHaveAttribute('href', '/id/project')
    await expect(page.getByRole('group', { name: id.study.facts.label })).toBeVisible()
    await expect(page.locator('article')).toHaveAttribute('lang', 'en')
  })

  test('the previous and next links lead to studies that exist', async ({ page, request }) => {
    await page.goto('/project/sulo')
    const hrefs = await page.getByRole('navigation', { name: en.study.foot.label }).getByRole('link').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    expect(hrefs.length).toBeGreaterThanOrEqual(1)
    for (const href of hrefs) expect((await request.get(href ?? '')).status(), href ?? '').toBe(200)
  })

  for (const scheme of ['dark', 'light'] as const) {
    for (const study of ['/project/sulo', '/design/gdgoc']) {
      test.describe(`${study} in the ${scheme} theme`, () => {
        test.use({ colorScheme: scheme })

        test('has no serious accessibility violation', async ({ page }) => {
          await page.goto(study)
          await readThrough(page)
          const { violations } = await new AxeBuilder({ page }).analyze()
          expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
        })
      })
    }
  }

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('a study still reads in full, with its figure, facts and contents', async ({ page }) => {
      await page.goto('/project/sulo')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByRole('navigation', { name: en.study.toc })).toBeVisible()
      await expect(page.locator('figure.drawn-figure')).toBeVisible()
      await expect(page.locator('.prose h2').first()).toBeVisible()
    })
  })
})
