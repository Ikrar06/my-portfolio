import { expect, test, type Page } from '@playwright/test'

const scrollTo = async (page: Page, y: number) => {
  await page.evaluate((top) => window.scrollTo(0, top), y)
  await page.waitForTimeout(120)
}

const centre = async (page: Page, selector: string) => {
  await page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(150)
}

const maskOf = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).maskImage)

const stateOf = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => ({
    seen: el.hasAttribute('data-seen'),
    opacity: getComputedStyle(el).opacity,
    y: new DOMMatrixReadOnly(getComputedStyle(el).transform).m42,
  }))

/** Everything that arrives and is not yet whole: faint, moved, clipped or still dithered. */
const unfinished = (page: Page) =>
  page.locator('main [data-reveal], main .work-row, main [data-resolve], main .prose > h2').evaluateAll((els) =>
    els
      .filter((el) => {
        const style = getComputedStyle(el)
        const clip = style.clipPath
        const clipped = clip !== 'none' && [...clip.matchAll(/([\d.e+-]+)%/g)].some((match) => Math.abs(Number(match[1])) > 0.01)
        const dithered = el.matches('[data-resolve]') && style.maskImage !== 'none'
        return style.opacity !== '1' || new DOMMatrixReadOnly(style.transform).m42 !== 0 || clipped || dithered
      })
      .map((el) => el.outerHTML.slice(0, 90)),
  )

const readThrough = (page: Page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 300) {
      window.scrollTo(0, y)
      await new Promise((done) => setTimeout(done, 40))
    }
    window.scrollTo(0, document.documentElement.scrollHeight)
  })

test.describe('arrival on scroll', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-motion', '')
  })

  test('a block below the window is held back, arrives once when it comes into view, and stays', async ({ page }) => {
    const block = '#experience ol > li'
    expect(await stateOf(page, block)).toMatchObject({ seen: false, opacity: '0' })
    // It appears in one step: text is never shown faint on its way in.
    expect(await page.locator(block).first().evaluate((el) => getComputedStyle(el).transitionDuration.split(',')[0].trim())).toBe('0s')
    expect((await stateOf(page, block)).y).toBeGreaterThan(0)
    await centre(page, block)
    await expect.poll(() => stateOf(page, block), { timeout: 3000 }).toEqual({ seen: true, opacity: '1', y: 0 })
    // It does not leave again, and does not arrive a second time.
    await scrollTo(page, 0)
    expect(await stateOf(page, block)).toEqual({ seen: true, opacity: '1', y: 0 })
    await centre(page, block)
    expect(await stateOf(page, block)).toEqual({ seen: true, opacity: '1', y: 0 })
  })

  test('scrolling itself drives nothing in the page: no block is tied to the scroll position', async ({ page }) => {
    await readThrough(page)
    const tied = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((el) => {
          const style = getComputedStyle(el)
          const before = getComputedStyle(el, '::before')
          const after = getComputedStyle(el, '::after')
          return [style, before, after].some((s) => s.animationName !== 'none' && s.animationTimeline !== 'auto' && s.animationTimeline !== '')
        })
        .map((el) => el.outerHTML.slice(0, 80)),
    )
    // Only the marker of the scale beside the sheet follows the scroll, and only where the scale is shown.
    expect(tied.filter((html) => !html.includes('data-marker'))).toEqual([])
    expect(tied.length).toBeLessThanOrEqual(1)
  })

  test('once everything has arrived, scrolling costs the page almost nothing: no layout and next to no restyling', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'measured once, on the laptop profile')
    // Narrower than the scale beside the sheet, whose marker is the one thing that follows the scroll.
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await readThrough(page)
    await page.waitForTimeout(4500)
    // Start below the hero: its figure opens once as the hero leaves, which is not scrolling cost.
    await scrollTo(page, 1200)
    await page.waitForTimeout(900)
    const client = await page.context().newCDPSession(page)
    await client.send('Performance.enable')
    const count = async (name: string) => (await client.send('Performance.getMetrics')).metrics.find((metric) => metric.name === name)!.value
    const before = { layouts: await count('LayoutCount'), styles: await count('RecalcStyleCount') }
    const frames = await page.evaluate(async () => {
      const end = document.documentElement.scrollHeight - innerHeight
      let n = 0
      for (let y = 1200; y < end; y += 40) {
        window.scrollTo(0, y)
        n += 1
        await new Promise((done) => requestAnimationFrame(done))
      }
      return n
    })
    expect(frames).toBeGreaterThan(100)
    expect((await count('LayoutCount')) - before.layouts).toBeLessThanOrEqual(4)
    // The mark in the header changes a few times on the way down; nothing else restyles.
    expect((await count('RecalcStyleCount')) - before.styles).toBeLessThanOrEqual(12)
  })

  test('a section title is printed row by row as it arrives', async ({ page }) => {
    const title = page.locator('#about h2 [data-reveal="print"]')
    expect(await title.evaluate((el) => getComputedStyle(el).clipPath)).toMatch(/inset\(0(px)? 0(px)? 100%/)
    expect(await title.evaluate((el) => getComputedStyle(el).transitionTimingFunction)).toMatch(/steps\(8/)
    await centre(page, '#about h2')
    await expect.poll(() => unfinished(page).then((left) => left.filter((html) => html.includes('data-reveal="print"') && html.includes('About'))), { timeout: 3000 }).toEqual([])
  })

  test('the rule under a section heading is drawn from the left when the heading arrives', async ({ page }) => {
    const scale = () => page.locator('#experience h2').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el, '::after').transform).a)
    expect(await scale()).toBe(0)
    await centre(page, '#experience h2')
    await expect.poll(scale, { timeout: 4000 }).toBe(1)
  })

  test('a figure resolves out of an ordered dither when it arrives, in held steps, and is then whole', async ({ page }) => {
    const figure = '#work figure >> nth=2 >> [data-resolve]'
    expect(await maskOf(page, figure)).toContain('url(')
    await centre(page, figure)
    expect(await page.locator(figure).first().evaluate((el) => getComputedStyle(el).animationTimingFunction)).toMatch(/^(step-end|steps\(1(, end)?\))$/)
    await expect.poll(() => maskOf(page, figure), { timeout: 3000 }).toBe('none')
  })

  test('the rows of the work list arrive one after another', async ({ page }) => {
    const rows = page.locator('#work .work-row')
    expect(new Set(await rows.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)))).toEqual(new Set(['0']))
    await centre(page, '#work > ol')
    await expect.poll(async () => new Set(await rows.evaluateAll((els) => els.filter((el) => el.hasAttribute('data-seen')).map((el) => getComputedStyle(el).opacity))), { timeout: 3000 }).toEqual(new Set(['1']))
    const delays = await rows.evaluateAll((els) => els.filter((el) => el.hasAttribute('data-seen')).map((el) => (el as HTMLElement).style.getPropertyValue('--arrive-delay')))
    expect(new Set(delays).size).toBeGreaterThan(1)
  })

  for (const path of ['/', '/project', '/design', '/project/sulo', '/id/project/nyc311']) {
    test(`after reading ${path} to its end nothing is left hidden, half drawn or out of place`, async ({ page }) => {
      await page.goto(path)
      await readThrough(page)
      await expect.poll(() => unfinished(page), { timeout: 5000 }).toEqual([])
    })
  }

  test('a page opened part-way down has the blocks above it already there, with no arrival', async ({ page }) => {
    // A fresh load at the address, not a jump within the page already open.
    await page.goto('about:blank')
    await page.goto('/#contact')
    const block = page.locator('#experience ol > li').first()
    await expect(block).toHaveAttribute('data-seen', 'passed')
    expect(await stateOf(page, '#experience ol > li')).toEqual({ seen: true, opacity: '1', y: 0 })
    expect(await block.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s')
  })

  test('a reader who jumps straight to the end still finds every block on the way back up', async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(300)
    await centre(page, '#experience ol > li')
    await expect.poll(() => stateOf(page, '#experience ol > li'), { timeout: 3000 }).toEqual({ seen: true, opacity: '1', y: 0 })
  })

  test('a control reached by keyboard is never inside a block that is still held back', async ({ page }) => {
    const input = page.locator('#contact form input[name="name"]')
    // Bring the field just inside the bottom edge, where its block would still be waiting, then focus it without scrolling.
    await input.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 4))
    await page.waitForTimeout(120)
    await input.evaluate((el: HTMLInputElement) => el.focus({ preventScroll: true, focusVisible: true } as FocusOptions))
    await expect
      .poll(() =>
        input.evaluate((el) => {
          for (let node: Element | null = el; node; node = node.parentElement) if (getComputedStyle(node).opacity !== '1') return true
          return false
        }),
      )
      .toBe(false)
  })

  test('the contact form can be reached from the header and filled', async ({ page }) => {
    await page.goto('/#contact')
    const name = page.locator('#contact form input[name="name"]')
    await name.fill('Ada Lovelace')
    await expect(name).toHaveValue('Ada Lovelace')
    await expect.poll(() => page.locator('#contact [data-reveal]').last().evaluate((el) => getComputedStyle(el).opacity), { timeout: 3000 }).toBe('1')
  })

  test('on paper the page is whole', async ({ page }) => {
    await page.emulateMedia({ media: 'print' })
    expect(new Set(await page.locator('main [data-reveal], main .work-row').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)))).toEqual(new Set(['1']))
    expect(await maskOf(page, '#work [data-resolve]')).toBe('none')
  })

  test('on a laptop the system figure comes apart once the hero has mostly scrolled away, and closes when it is back', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'on a touch screen the figure is shown open')
    const figure = page.locator('.exploded')
    const open = () => figure.evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--open-scroll')))
    expect(await open()).toBe(0)
    await scrollTo(page, 420)
    await expect(figure).toHaveAttribute('data-scrolled', '')
    await expect.poll(open, { timeout: 2000 }).toBe(1)
    await scrollTo(page, 0)
    await expect(figure).not.toHaveAttribute('data-scrolled', '')
    await expect.poll(open, { timeout: 2000 }).toBe(0)
  })

  test('an orange marker glides down the scale at the edge of the sheet with the reading position', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'the scale only shows where there is room beside the sheet')
    await page.setViewportSize({ width: 1600, height: 900 })
    test.skip(!(await page.evaluate(() => CSS.supports('animation-timeline: scroll()'))), 'no scroll-driven animations: the scale is not shown')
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
    // It is moved, not laid out again: its place in the layout never changes, so scrolling costs no layout.
    expect(await marker.evaluate((el) => getComputedStyle(el).top)).toBe('0px')
    expect(await marker.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)).toBeGreaterThan(100)
  })

  test('the scale stays out of the way on a narrow window', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(page.locator('[data-sheet-scale]')).toBeHidden()
  })

  test('images on a case study and in the archive resolve the same way', async ({ page }) => {
    await page.goto('/design')
    await centre(page, 'main [data-resolve]')
    await expect.poll(() => maskOf(page, 'main [data-resolve]'), { timeout: 3000 }).toBe('none')
    await page.goto('/project/chatbot-pustu')
    await centre(page, '[data-cover][data-resolve]')
    await expect.poll(() => maskOf(page, '[data-cover][data-resolve]'), { timeout: 3000 }).toBe('none')
  })
})

test.describe('for a person who asked for less motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('nothing is held back, masked, drawn or moved', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', '')
    expect(await maskOf(page, '#work [data-resolve]')).toBe('none')
    expect(await page.locator('#experience h2').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el, '::after').transform).a)).toBe(1)
    expect(new Set(await page.locator('main [data-reveal], main .work-row').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)))).toEqual(new Set(['1']))
  })
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('nothing is held back: every block and every row of the work list is simply there', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', '')
    const rows = await page.locator('#work .work-row').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))
    expect(rows.length).toBe(6)
    expect(new Set(rows)).toEqual(new Set(['1']))
    expect(new Set(await page.locator('main [data-reveal]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)))).toEqual(new Set(['1']))
    expect(await maskOf(page, '#work [data-resolve]')).toBe('none')
  })
})
