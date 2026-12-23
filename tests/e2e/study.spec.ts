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
  // Galleries scroll sideways: bring every image of every strip on screen once, so the lazy ones load.
  await page.evaluate(async () => {
    for (const strip of document.querySelectorAll<HTMLElement>('[data-strip]')) {
      strip.scrollIntoView({ block: 'center' })
      for (let x = 0; x <= strip.scrollWidth; x += 400) {
        strip.scrollLeft = x
        await new Promise((done) => setTimeout(done, 40))
      }
      strip.scrollLeft = 0
    }
  })
  await page.waitForFunction(() => [...document.images].every((image) => image.complete), undefined, { timeout: 20_000 })
}

test.describe('case studies', () => {
  test('every study has one top-level heading, no broken image and no sideways scroll on a small phone', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 360, height: 740 })
    expect(STUDIES.length).toBe(24)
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
    await toc.getByRole('link', { name: 'What a student gets' }).click()
    await expect(page).toHaveURL(/#what-a-student-gets$/)
    await expect(page.locator('#what-a-student-gets')).toBeInViewport()
    await expect(toc).toBeInViewport()
  })

  test('the contents mark the part being read with one square that goes along, and with nothing before the text', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/tabe-lontara', { waitUntil: 'load' })
    const toc = page.getByRole('navigation', { name: en.study.toc })
    const current = toc.locator('[aria-current]')
    const mark = toc.locator('.toc-mark')
    const headings = page.locator('.prose h2')
    await expect(current).toHaveCount(0)
    await expect(mark).toHaveCSS('opacity', '0')
    for (const index of [0, 2, 1]) {
      await headings.nth(index).evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 120, behavior: 'instant' }))
      await expect(current).toHaveCount(1)
      await expect(current).toHaveText((await headings.nth(index).textContent())!)
      await expect(mark).toHaveCSS('opacity', '1')
      await expect.poll(async () => {
        const [square, entry] = [(await mark.boundingBox())!, (await current.boundingBox())!]
        return Math.abs(square.y + square.height / 2 - entry.y - entry.height / 2) + (square.x + square.width < entry.x ? 0 : 100)
      }).toBeLessThan(1.5)
    }
  })

  test('the contents follow a jump that goes past headings in one step, down and up', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/tabe-lontara', { waitUntil: 'load' })
    const current = page.getByRole('navigation', { name: en.study.toc }).locator('[aria-current]')
    const headings = page.locator('.prose h2')
    // Into the middle of a part, its own heading already above the window, as find in page or a dragged scroll bar does.
    for (const index of [1, 4, 2]) {
      await headings.nth(index).evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + 60, behavior: 'instant' }))
      await expect(current).toHaveText((await headings.nth(index).textContent())!)
    }
  })

  test('every link of the contents marks its own part once it has landed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const study of ['/project/tabe-lontara', '/project/pokja-ai-rag-assistant']) {
      await page.goto(study, { waitUntil: 'load' })
      const links = page.getByRole('navigation', { name: en.study.toc }).getByRole('link')
      for (let index = 0; index < (await links.count()); index += 1) {
        await links.nth(index).click()
        await expect(links.nth(index), `${study} ${index}`).toHaveAttribute('aria-current', 'location')
      }
    }
  })

  for (const [path, badge] of [['', '1st place, Makassar Hackathon'], ['/id', 'Juara 1, Makassar Hackathon']] as const) {
    test(`${path || '/'}project/tabe-lontara opens on what it won, and no other study does`, async ({ page }) => {
      for (const width of [320, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(`${path}/project/tabe-lontara`)
        await expect(page.locator('.study-words [data-award]')).toHaveText(badge)
        // The kind and the year share a line, whatever the badge takes.
        const [kind, year] = [(await page.locator('.study-words [data-chip]').boundingBox())!, (await page.locator('.study-words [data-fact="year"]').boundingBox())!]
        expect(Math.abs(kind.y + kind.height / 2 - year.y - year.height / 2)).toBeLessThan(3)
        expect(await noSidewaysScroll(page)).toBe(true)
      }
      await page.goto(`${path}/project/sulo`)
      await expect(page.locator('.study-words [data-award]')).toHaveCount(0)
    })
  }

  test('images in the text keep to its edges, a wide screen ends where the column does, and none is on the page twice', async ({ page }) => {
    for (const study of ['/project/tabe-lontara', '/project/cirebon-kuring-cafe', '/id/project/self-driving-car-rl']) {
      for (const width of [320, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(study, { waitUntil: 'load' })
        const column = await page.locator('.study-body').evaluate((el) => { const { left, right } = el.getBoundingClientRect(); return { left, right } })
        const text = await page.locator('.prose > p').first().evaluate((el) => { const { left, right } = el.closest('.prose')!.getBoundingClientRect(); return { left, right } })
        for (const [shape, left, right] of await page.locator('.prose-shots').evaluateAll((all) => all.map((el) => { const box = el.getBoundingClientRect(); return [(el as HTMLElement).dataset.shape!, box.left, box.right] as const }))) {
          expect(Math.abs(left - text.left), `${study} ${width} ${shape}`).toBeLessThan(1.5)
          expect(Math.abs(right - (shape === 'wide' && width >= 1024 ? column.right : text.right)), `${study} ${width} ${shape}`).toBeLessThan(1.5)
        }
        expect(await noSidewaysScroll(page), `${study} ${width}`).toBe(true)
      }
      const files = await page.locator('article [data-shot], article [data-cover] img').evaluateAll((all) => all.map((el) => el.getAttribute('href') ?? new URL((el as HTMLImageElement).src).searchParams.get('url')))
      expect(new Set(files).size, study).toBe(files.length)
    }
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

  test('a table in a study is readable in the light theme', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'light', viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await page.goto('/project/chatbot-pustu')
    const header = page.locator('.prose th').first()
    await header.scrollIntoViewIfNeeded()
    expect(await header.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(95, 91, 83)')
    await context.close()
  })

  for (const [path, width] of [['/project/nyc-311-data-mining', 1440], ['/project/nyc-311-data-mining', 390], ['/project/chatbot-pustu', 390]] as const) {
    test(`${path} at ${width}px: the summary and the stack under it share one rule, not two stacked into a thick one`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(path)
      const rules = await page.evaluate(() => {
        const last = [...document.querySelectorAll('section dl > div')].at(-1)!
        const stack = document.getElementById('study-stack')!.closest('[data-reveal]')!
        return {
          gap: Math.round(stack.getBoundingClientRect().top - last.getBoundingClientRect().bottom),
          under: parseFloat(getComputedStyle(last).borderBottomWidth),
          over: parseFloat(getComputedStyle(stack).borderTopWidth),
        }
      })
      // Where the two blocks touch, only one of them draws the line.
      if (rules.gap < 4) expect(rules.under + rules.over).toBe(1)
    })
  }

  test('on a small phone a wide table stays a table and scrolls inside its own block', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/project/ecommerce-trust-simulation')
    const tables = await page.locator('.prose table').evaluateAll((all) =>
      all.map((table) => ({
        display: getComputedStyle(table).display,
        held: table.parentElement!.scrollWidth >= table.getBoundingClientRect().width - 1 && table.parentElement!.clientWidth <= 360,
        scrolls: getComputedStyle(table.parentElement!).overflowX,
      })),
    )
    expect(tables.length).toBeGreaterThan(0)
    for (const table of tables) expect(table).toEqual({ display: 'table', held: true, scrolls: 'auto' })
    expect(await noSidewaysScroll(page)).toBe(true)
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

  test('on a laptop a featured study opens on its scene beside the words, with the facts in the same window', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!
    const scene = (await page.locator('[data-study-scene]').boundingBox())!
    expect(title.x + title.width).toBeLessThanOrEqual(scene.x)
    const ways = (await page.getByRole('list', { name: en.study.links.label }).boundingBox())!
    expect(ways.y).toBeGreaterThan(title.y + title.height - 1)
    const facts = (await page.getByRole('group', { name: en.study.facts.label }).boundingBox())!
    expect(facts.y + facts.height).toBeLessThanOrEqual(901)
  })

  for (const width of [390, 768, 1024, 1440] as const) {
    test(`at ${width}px the arrow of a link stands on the line of the last word before it, in the archive and at the foot of a study`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const path of ['/design', '/project/chatbot-pustu', '/project/nyc-311-data-mining', '/design/gdgoc']) {
        await page.goto(path)
        const off = await page.locator('main .whitespace-nowrap > svg').evaluateAll((arrows) =>
          arrows.map((arrow) => {
            const word = document.createRange()
            word.selectNode(arrow.previousSibling!)
            const [line, box] = [word.getBoundingClientRect(), arrow.getBoundingClientRect()]
            return box.top >= line.top - 2 && box.bottom <= line.bottom + 6
          }),
        )
        expect(off.length, path).toBeGreaterThan(0)
        expect(new Set(off), path).toEqual(new Set([true]))
      }
    })
  }

  test('on a phone a set of desktop screens only is framed wide, with no empty bands above and below', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/project/iconnet-opex-dashboard')
    const image = page.locator('[data-gallery="final"] [data-strip] img').first()
    await image.scrollIntoViewIfNeeded()
    const box = await image.boundingBox()
    expect(box!.width / box!.height).toBeGreaterThan(1.6)
    expect(box!.height).toBeGreaterThan(150)
  })

  for (const width of [390, 1440] as const) {
    test(`at ${width}px a gallery is one tidy row: every image the same height, scrolling sideways inside the page`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/project/sulo')
      const strip = page.locator('[data-gallery="final"] [data-strip]')
      await strip.scrollIntoViewIfNeeded()
      const shape = await strip.evaluate((el) => ({
        heights: [...new Set([...el.querySelectorAll('img')].map((image) => Math.round(image.getBoundingClientRect().height)))],
        widest: Math.max(...[...el.querySelectorAll('li')].map((item) => Math.ceil(item.getBoundingClientRect().width))),
        captionGap: Math.max(...[...el.querySelectorAll('li')].map((item) => { const image = item.querySelector('img'); const caption = item.querySelector('p'); return image && caption ? caption.getBoundingClientRect().top - image.getBoundingClientRect().bottom : 0 })),
        scrolls: el.scrollWidth > el.clientWidth + 50,
        snaps: getComputedStyle(el).scrollSnapType,
        captionsFit: [...el.querySelectorAll('li')].every((item) => item.scrollWidth <= Math.ceil(item.getBoundingClientRect().width) + 1),
      }))
      // Every image has the same height (on a phone each sits whole inside the same square frame), so the row has no ragged foot.
      expect(shape.heights).toHaveLength(1)
      // An image that has not loaded yet already holds its place: nothing collapses to its border and jumps later.
      expect(shape.heights[0]).toBeGreaterThan(150)
      expect(shape.widest).toBeLessThanOrEqual(width)
      // A caption sits right under its own image, however tall the neighbours are.
      expect(shape.captionGap).toBeLessThanOrEqual(16)
      expect(shape.scrolls).toBe(true)
      expect(shape.snaps).toMatch(/^x/)
      expect(shape.captionsFit).toBe(true)
      expect(await noSidewaysScroll(page)).toBe(true)
    })
  }

  test('a gallery says plainly that it scrolls: two arrow buttons and its own bar, in place of the browser\'s scrollbar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    const gallery = page.locator('[data-gallery="final"]')
    const strip = gallery.locator('[data-strip]')
    const previous = gallery.getByRole('button', { name: en.study.strip.previous })
    const next = gallery.getByRole('button', { name: en.study.strip.next })
    await strip.scrollIntoViewIfNeeded()
    await expect(next).toBeVisible()
    await expect(previous).toHaveAttribute('aria-disabled', 'true')
    await expect(next).toHaveAttribute('aria-disabled', 'false')
    expect(await strip.evaluate((el) => getComputedStyle(el).scrollbarWidth)).toBe('none')

    const thumb = gallery.locator('[data-strip-thumb]')
    const left = () => thumb.evaluate((el) => el.getBoundingClientRect().left)
    const start = await left()
    await next.click()
    await expect.poll(() => strip.evaluate((el) => el.scrollLeft), { timeout: 3000 }).toBeGreaterThan(200)
    await expect(previous).toHaveAttribute('aria-disabled', 'false')
    await expect.poll(left).toBeGreaterThan(start + 10)

    // At the far end there is nothing more to show, and the button says so.
    await strip.evaluate((el) => el.scrollTo({ left: el.scrollWidth }))
    await expect(next).toHaveAttribute('aria-disabled', 'true')
    await previous.click()
    await expect(next).toHaveAttribute('aria-disabled', 'false')
  })

  test('the buttons of a gallery are large enough to press on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/project/sulo')
    const next = page.locator('[data-gallery="final"]').getByRole('button', { name: en.study.strip.next })
    await next.scrollIntoViewIfNeeded()
    const box = await next.boundingBox()
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44)
  })

  test.describe('a gallery without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('still scrolls, with the browser\'s own thin bar and no dead buttons', async ({ page }) => {
      await page.goto('/project/sulo')
      const gallery = page.locator('[data-gallery="final"]')
      await expect(gallery.getByRole('button')).toHaveCount(0)
      expect(await gallery.locator('[data-strip]').evaluate((el) => getComputedStyle(el).scrollbarWidth)).toBe('thin')
    })
  })

  test('a gallery can be moved with the keyboard alone', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'no hardware keyboard')
    await page.goto('/project/sulo')
    const strip = page.locator('[data-gallery="final"] [data-strip]')
    await strip.focus()
    // WebKit now and then loses a key in the first moments of a page: a reader presses again.
    await expect(async () => {
      await page.keyboard.press('ArrowRight')
      await expect.poll(() => strip.evaluate((el) => el.scrollLeft), { timeout: 700 }).toBeGreaterThan(0)
    }).toPass({ timeout: 5000 })
  })

  test('the facts are one row on a laptop and never overflow on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project/sulo')
    // The facts come in one after another, so they stand on one line once the last has settled.
    const tops = () => page.locator('.study-facts [data-fact]').evaluateAll((cells) => new Set(cells.map((cell) => Math.round(cell.getBoundingClientRect().top))).size)
    await expect.poll(tops).toBe(1)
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
    await expect(page.getByRole('navigation', { name: id.study.toc }).getByRole('link')).toHaveText(['Tugas yang tersebar di tiap halaman mata kuliah', 'Cara Sulo menjaga kepercayaan', 'Yang didapat mahasiswa'])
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

    test('a study still reads in full, with its scene, facts and contents', async ({ page }) => {
      await page.goto('/project/sulo')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByRole('navigation', { name: en.study.toc })).toBeVisible()
      await expect(page.locator('[data-study-scene]')).toBeVisible()
      await expect(page.locator('.prose h2').first()).toBeVisible()
    })
  })
})

test.describe('the two indexes', () => {
  for (const [path, messages] of [['', en], ['/id', id]] as const) {
    test(`${path || '/'}project lists all eighteen studies, each leading to a page that exists`, async ({ page, request }) => {
      await page.goto(`${path}/project`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.pages.projectIndex)
      const hrefs = await page.locator('main a.work-row').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
      expect(hrefs).toHaveLength(18)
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

  test('the index of projects has the same shared highlight under the pointer as the landing page', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'touch screens have no hover')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/project')
    const row = page.locator('main .work-row').first()
    await row.scrollIntoViewIfNeeded()
    await row.hover()
    const highlight = page.locator('.work-highlight')
    await expect(highlight).toHaveAttribute('data-on', '')
    // The highlight spans the list and is clipped to the row it is on.
    const band = () =>
      highlight.evaluate((el) => {
        const [top, , bottom] = [...getComputedStyle(el).clipPath.matchAll(/([\d.]+)px/g)].map((match) => Number(match[1]))
        return el.getBoundingClientRect().height - top - (bottom ?? top)
      })
    const height = (await row.boundingBox())!.height
    await expect.poll(async () => Math.abs((await band()) - height)).toBeLessThan(3)
  })
})
