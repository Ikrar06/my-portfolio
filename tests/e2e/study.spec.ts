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

/** Studies that have no Indonesian text yet, as paths under /id. Empty once everything is translated. */
const untranslated = (kind: 'projects' | 'design') => {
  const translated = new Set(fs.readdirSync(path.join(process.cwd(), 'content', 'id', kind)))
  return fs
    .readdirSync(path.join(process.cwd(), 'content', 'en', kind))
    .filter((file) => file.endsWith('.mdx') && !translated.has(file))
    .map((file) => {
      const source = fs.readFileSync(path.join(process.cwd(), 'content', 'en', kind, file), 'utf8')
      const slug = source.match(/^slug:\s*"?([^"\n]+)"?/m)?.[1] ?? file.replace(/\.mdx$/, '')
      return `/id/${kind === 'projects' ? 'project' : 'design'}/${slug}`
    })
}
const UNTRANSLATED = [...untranslated('projects'), ...untranslated('design')]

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

  test('running text keeps a readable measure on a laptop: under 80 characters a line', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    const longest = await page.locator('.prose p').evaluateAll((paragraphs) =>
      Math.max(
        ...paragraphs.map((paragraph) => {
          const lines = Math.max(1, Math.round(paragraph.getBoundingClientRect().height / parseFloat(getComputedStyle(paragraph).lineHeight)))
          return lines < 3 ? 0 : (paragraph.textContent ?? '').length / lines
        }),
      ),
    )
    expect(longest).toBeGreaterThan(40)
    expect(longest).toBeLessThan(80)
  })

  test('a table in a study is readable in the light theme: its header is ink on paper', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'light', viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await page.goto('/project/chatbot-pustu')
    const header = page.locator('.prose th').first()
    await header.scrollIntoViewIfNeeded()
    expect(await header.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(11, 11, 12)')
    expect(await page.locator('.prose [class]').count()).toBe(0)
    await context.close()
  })

  test('a transparent piece in the archive sits on its own ground, the same in both themes', async ({ browser }) => {
    const grounds: string[] = []
    for (const colorScheme of ['light', 'dark'] as const) {
      const context = await browser.newContext({ colorScheme })
      const page = await context.newPage()
      await page.goto('/design')
      grounds.push(await page.locator('img[src*="foundingfatherlogo"]').evaluate((el) => getComputedStyle(el).backgroundColor))
      await context.close()
    }
    expect(grounds).toEqual(['rgb(10, 10, 10)', 'rgb(10, 10, 10)'])
  })

  test('on a laptop a featured study sets its figure beside the summary, and the title beside the lead', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    const figure = await page.locator('figure.drawn-figure').boundingBox()
    const summary = await page.getByRole('region', { name: en.study.summary.label }).boundingBox()
    expect((figure?.x ?? 0) + (figure?.width ?? 0)).toBeLessThanOrEqual(summary?.x ?? 0)
    const title = await page.getByRole('heading', { level: 1 }).boundingBox()
    const lead = await page.locator('header h1 + p').boundingBox()
    expect((title?.x ?? 0) + (title?.width ?? 0)).toBeLessThanOrEqual(lead?.x ?? 0)
  })

  for (const study of ['/project/chatbot-pustu', '/project/pokja-ai-rag-assistant', '/design/gdgoc']) {
    for (const width of [360, 390, 768, 1024, 1440] as const) {
      test(`${study} at ${width}px: every row of the fact block spans the block, so no rule is left open`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(study)
        const rows = await page.locator('[role=group] dl').evaluate((list) => {
          const block = list.parentElement!.getBoundingClientRect()
          const byTop = new Map<number, number>()
          for (const cell of list.children) {
            const box = cell.getBoundingClientRect()
            byTop.set(Math.round(box.top), (byTop.get(Math.round(box.top)) ?? 0) + box.width)
          }
          return [...byTop.values()].map((sum) => Math.round(sum - block.width))
        })
        expect(rows.length).toBeGreaterThanOrEqual(1)
        // Each row's cells add up to the block's width (cells overlap the clipped outer rule by a pixel).
        for (const difference of rows) expect(Math.abs(difference)).toBeLessThanOrEqual(2)
      })
    }
  }

  test('in the archive the arrow of a study follows the last word of its title, however it wraps', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/design')
    const placed = await page.getByRole('list', { name: en.index.studies }).locator('a').evaluateAll((links) =>
      links.map((link) => {
        const title = link.querySelector('span > span') as HTMLElement
        const arrow = link.querySelector('svg.arrow-step') as SVGElement
        const lines = [...title.getClientRects()]
        const last = lines.at(-1)!
        const box = arrow.getBoundingClientRect()
        return box.top >= last.top - 2 && box.bottom <= last.bottom + 6
      }),
    )
    expect(placed).toEqual(placed.map(() => true))
  })

  for (const width of [390, 768, 1024, 1440] as const) {
    test(`at ${width}px no arrow is left alone on a line, in the archive or at the foot of a study`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const path of ['/design', '/project/chatbot-pustu', '/project/nyc-311-data-mining', '/design/gdgoc']) {
        await page.goto(path)
        const alone = await page.locator('main svg.arrow-step').evaluateAll((arrows) =>
          arrows.filter((arrow) => {
            const word = arrow.previousElementSibling
            if (!word || arrow.getClientRects().length === 0) return false
            const lastLine = [...word.getClientRects()].at(-1)!
            return arrow.getBoundingClientRect().top > lastLine.bottom - 2
          }).length,
        )
        expect(alone, path).toBe(0)
      }
    })
  }

  test('the facts are a ruled row on a laptop and never overflow on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    const tops = await page.locator('[data-fact]').evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(1)
    await page.setViewportSize({ width: 360, height: 740 })
    expect(await noSidewaysScroll(page)).toBe(true)
  })

  test('on the Indonesian site an untranslated study says so in Indonesian and labels itself in Indonesian', async ({ page }) => {
    test.skip(UNTRANSLATED.length === 0, 'every study has an Indonesian text; the fallback is covered by unit tests')
    await page.goto(UNTRANSLATED[0])
    await expect(page.getByRole('note')).toHaveText(id.fallback.notice)
    await expect(page.getByRole('link', { name: new RegExp(`${id.study.back.project}|${id.study.back.design}`) })).toBeVisible()
    await expect(page.getByRole('group', { name: id.study.facts.label })).toBeVisible()
    await expect(page.locator('article')).toHaveAttribute('lang', 'en')
  })

  test('a translated study reads in Indonesian on the Indonesian site, with no notice', async ({ page }) => {
    await page.goto('/id/project/sulo')
    await expect(page.getByRole('note')).toHaveCount(0)
    await expect(page.locator('article')).toHaveAttribute('lang', 'id')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sulo: Teman Belajar untuk Mahasiswa Unhas')
    await expect(page.getByRole('navigation', { name: id.study.toc }).getByRole('link')).toHaveText(['Masalahnya', 'Pendekatannya', 'Hasilnya'])
  })

  test('the previous and next links lead to studies that exist', async ({ page, request }) => {
    await page.goto('/project/sulo')
    const hrefs = await page.getByRole('navigation', { name: en.study.foot.label }).getByRole('link').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    expect(hrefs.length).toBeGreaterThanOrEqual(1)
    for (const href of hrefs) expect((await request.get(href ?? '')).status(), href ?? '').toBe(200)
  })

  for (const scheme of ['dark', 'light'] as const) {
    for (const study of ['/project/sulo', '/design/gdgoc', '/project/nyc-311-data-mining', '/project/chatbot-pustu']) {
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

test.describe('the two indexes', () => {
  for (const [path, messages] of [['', en], ['/id', id]] as const) {
    test(`${path || '/'}project lists all sixteen studies, each leading to a page that exists`, async ({ page, request }) => {
      await page.goto(`${path}/project`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.pages.projectIndex)
      const hrefs = await page.locator('main ul a').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
      expect(hrefs).toHaveLength(16)
      for (const href of hrefs) expect((await request.get(href ?? '')).status(), href ?? '').toBe(200)
    })

    test(`${path || '/'}design shows six studies and the single pieces, with no broken image`, async ({ page }) => {
      await page.goto(`${path}/design`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.pages.designIndex)
      await expect(page.getByRole('list', { name: messages.index.studies }).getByRole('link')).toHaveCount(6)
      expect(await page.getByRole('list', { name: messages.index.shots }).getByRole('listitem').count()).toBeGreaterThanOrEqual(1)
      await readThrough(page)
      expect(await page.evaluate(() => [...document.images].filter((image) => image.naturalWidth === 0).length)).toBe(0)
    })
  }

  for (const index of ['/project', '/design']) {
    test(`${index} fits a small phone`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 })
      await page.goto(index)
      expect(await noSidewaysScroll(page)).toBe(true)
    })

    for (const scheme of ['dark', 'light'] as const) {
      test.describe(`${index} in the ${scheme} theme`, () => {
        test.use({ colorScheme: scheme })

        test('has no serious accessibility violation', async ({ page }) => {
          await page.goto(index)
          await readThrough(page)
          const { violations } = await new AxeBuilder({ page }).analyze()
          expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
        })
      })
    }
  }

  test('a row of the project index inverts under the pointer and its arrow steps forward', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project')
    const row = page.locator('main ul a').first()
    await row.hover()
    const colours = await row.evaluate((el) => ({ background: getComputedStyle(el).backgroundColor, text: getComputedStyle(el).color }))
    expect(colours.background).toBe('rgb(237, 237, 234)')
    expect(colours.text).toBe('rgb(10, 10, 10)')
    await expect.poll(() => row.locator('svg').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)).toBe(4)
  })
})

