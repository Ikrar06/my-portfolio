import { expect, test, type Page } from '@playwright/test'

const supported = (page: Page) => page.evaluate(() => CSS.supports('animation-timeline: view()'))

const scrollTo = async (page: Page, y: number) => {
  await page.evaluate((top) => window.scrollTo(0, top), y)
  await page.waitForTimeout(120)
}

const centre = async (page: Page, selector: string) => {
  await page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(150)
}

const maskOf = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).maskImage)

test.describe('scroll-driven motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    test.skip(!(await supported(page)), 'this browser has no scroll-driven animations; the page is simply static')
  })

  test('a figure resolves out of an ordered dither as it scrolls into view, and is whole once it is there', async ({ page }) => {
    const sheet = '#work [data-resolve]'
    expect(await maskOf(page, sheet)).toMatch(/^url\("data:image\/svg\+xml/)
    await centre(page, sheet)
    expect(await maskOf(page, sheet)).toBe('none')
  })

  test('the dither has finer steps in between: it is a held sequence, not a fade', async ({ page }) => {
    const sheet = page.locator('#work [data-resolve]').first()
    const seen = new Set<string>()
    const top = await sheet.evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
    const height = page.viewportSize()!.height
    for (let y = top - height; y <= top - height * 0.4; y += 12) {
      await page.evaluate((to) => window.scrollTo(0, to), y)
      seen.add(await sheet.evaluate((el) => getComputedStyle(el).maskImage))
    }
    expect(seen.size).toBeGreaterThanOrEqual(4)
    expect(await sheet.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
  })

  test('the rule under a section heading is drawn from the left, following the scroll, as the section arrives', async ({ page }) => {
    const scale = () =>
      page.locator('#experience h2').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el, '::after').transform).a)
    expect(await scale()).toBeLessThan(1)
    await centre(page, '#experience h2')
    expect(await scale()).toBe(1)
    expect(await page.locator('#experience h2').evaluate((el) => getComputedStyle(el, '::after').animationTimingFunction)).toBe('linear')
  })

  test('text and components step up into place as they are scrolled to, and are whole once they are on screen', async ({ page }) => {
    const blocks = page.locator('main [data-reveal]:not([data-reveal="print"])')
    expect(await blocks.count()).toBeGreaterThanOrEqual(25)
    const role = page.locator('#experience ol > li').first()
    const state = () =>
      role.evaluate((el) => ({ opacity: getComputedStyle(el).opacity, y: new DOMMatrixReadOnly(getComputedStyle(el).transform).m42, timing: getComputedStyle(el).animationTimingFunction }))
    expect(await state()).toMatchObject({ opacity: '0', y: 24 })
    // What moves with the scroll follows it continuously: held steps under a moving page read as a stutter.
    expect((await state()).timing).toContain('linear')
    // On its way in a block is either not there or fully opaque: never a readable-but-faint text.
    const seen = new Set<string>()
    const top = await role.evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
    const height = page.viewportSize()!.height
    for (let y = top - height - 20; y <= top - height + 400; y += 10) {
      await page.evaluate((to) => window.scrollTo(0, to), y)
      seen.add((await state()).opacity)
    }
    expect([...seen].sort()).toEqual(['0', '1'])
    await centre(page, '#experience ol > li')
    expect(await state()).toMatchObject({ opacity: '1', y: 0 })
    // Every part of the page is whole once the reader has reached the end.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 300) {
        window.scrollTo(0, y)
        await new Promise((done) => requestAnimationFrame(done))
      }
    })
    await centre(page, '#contact form')
    for (const selector of ['#about [data-reveal]', '#contact [data-reveal]']) {
      expect(new Set(await page.locator(selector).evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))), selector).toEqual(new Set(['1']))
    }
  })

  test('a section title is printed row by row as it arrives', async ({ page }) => {
    const title = page.locator('#about h2 [data-reveal="print"]')
    expect(await title.evaluate((el) => getComputedStyle(el).clipPath)).toMatch(/inset\(0(px)? 0(px)? 100%/)
    await centre(page, '#about h2')
    expect(await title.evaluate((el) => getComputedStyle(el).clipPath)).toMatch(/^inset\(0(px|%)?( 0(px|%)?){0,3}\)$|^none$/)
  })

  test('the arrival happens where it can be seen: a block is still on its way up, and a title still printing, when it is wholly on screen', async ({ page }) => {
    const height = page.viewportSize()!.height
    // The top of the element sits `above` px over the bottom edge of the window.
    const place = (selector: string, above: number) =>
      page.locator(selector).first().evaluate((el, [h, a]) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - h + a), [height, above])
    const title = '#about h2 [data-reveal="print"]'
    const box = await page.locator(title).first().evaluate((el) => el.getBoundingClientRect().height)
    await place(title, box + 40)
    await page.waitForTimeout(120)
    const clip = await page.locator(title).first().evaluate((el) => getComputedStyle(el).clipPath)
    const hidden = Number(/inset\(0(?:px)? 0(?:px)? ([\d.]+)%/.exec(clip)?.[1] ?? 0)
    expect(hidden, clip).toBeGreaterThan(0)
    expect(hidden, clip).toBeLessThan(100)

    const block = '#experience ol > li'
    await place(block, 96)
    await page.waitForTimeout(120)
    const state = await page.locator(block).first().evaluate((el) => ({ opacity: getComputedStyle(el).opacity, y: new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 }))
    expect(state.opacity).toBe('1')
    expect(state.y).toBeGreaterThan(0)
    expect(state.y).toBeLessThan(24)
  })

  for (const path of ['/', '/project', '/design', '/project/sulo', '/id/project/nyc311']) {
    test(`at the very end of ${path} nothing is left hidden, half drawn or out of place`, async ({ page }) => {
      await page.goto(path)
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 300) {
          window.scrollTo(0, y)
          await new Promise((done) => requestAnimationFrame(done))
        }
        window.scrollTo(0, document.documentElement.scrollHeight)
      })
      await page.waitForTimeout(200)
      const unfinished = await page.locator('main [data-reveal], main .work-row, main [data-resolve], main .prose > h2').evaluateAll((els) =>
        els
          .filter((el) => {
            const style = getComputedStyle(el)
            const clip = style.clipPath
            const clipped = clip !== 'none' && !/^inset\(0(px|%)?( 0(px|%)?){0,3}\)$/.test(clip)
            return style.opacity !== '1' || new DOMMatrixReadOnly(style.transform).m42 !== 0 || style.maskImage !== 'none' || clipped
          })
          .map((el) => el.outerHTML.slice(0, 90)),
      )
      expect(unfinished).toEqual([])
    })
  }

  test('a control reached by keyboard is never inside a block that has not appeared yet', async ({ page }) => {
    const input = page.locator('#contact form input[name="name"]')
    // Bring the field just inside the bottom edge, where its block would still be waiting, then focus it without scrolling.
    await input.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 4))
    await page.waitForTimeout(120)
    await input.evaluate((el: HTMLInputElement) => el.focus({ preventScroll: true, focusVisible: true } as FocusOptions))
    const hidden = await input.evaluate((el) => {
      for (let node: Element | null = el; node; node = node.parentElement) if (getComputedStyle(node).opacity !== '1') return true
      return false
    })
    expect(hidden).toBe(false)
  })

  test('on paper the page is whole: scrolling drives nothing in print', async ({ page }) => {
    await page.emulateMedia({ media: 'print' })
    expect(new Set(await page.locator('main [data-reveal], main .work-row').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)))).toEqual(new Set(['1']))
    expect(await maskOf(page, '#work [data-resolve]')).toBe('none')
  })

  test('the contact form can still be reached and filled after it has stepped in', async ({ page }) => {
    await page.goto('/#contact')
    const name = page.locator('#contact form input[name="name"]')
    await name.fill('Ada Lovelace')
    await expect(name).toHaveValue('Ada Lovelace')
    expect(await page.locator('#contact [data-reveal]').last().evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
  })

  test('the rows of the work list arrive one at a time as the list scrolls in', async ({ page }) => {
    const rows = page.locator('#work .work-row')
    const opacities = () => rows.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))
    await page.locator('#work figure').nth(2).evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await page.waitForTimeout(150)
    const partway = await opacities()
    await centre(page, '#experience')
    expect(new Set(await opacities())).toEqual(new Set(['1']))
    expect(partway.every((value) => value === '0' || value === '1')).toBe(true)
  })

  test('on a laptop the system figure comes apart as the page scrolls away from the hero', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'on a touch screen the figure is already open')
    const y = (layer: string) =>
      page.locator(`.exploded [data-plate="${layer}"]`).evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)
    const spread = async () => (await y('data')) - (await y('product'))
    const closed = await spread()
    expect(closed).toBeLessThan(-200)
    await scrollTo(page, 600)
    expect(await spread()).toBe(0)
    await scrollTo(page, 0)
    expect(await spread()).toBe(closed)
  })

  test('a blue marker glides down the scale at the edge of the sheet with the reading position', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'the scale only shows where there is room beside the sheet')
    await page.setViewportSize({ width: 1600, height: 900 })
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
    const cover = 'main [data-resolve]'
    await centre(page, cover)
    expect(await maskOf(page, cover)).toBe('none')
    await page.goto('/project/chatbot-pustu')
    await centre(page, '[data-cover][data-resolve]')
    expect(await maskOf(page, '[data-cover][data-resolve]')).toBe('none')
  })
})

test.describe('scroll-driven motion, for a person who asked for less motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('nothing is masked, drawn or moved by scrolling', async ({ page }) => {
    await page.goto('/')
    expect(await maskOf(page, '#work [data-resolve]')).toBe('none')
    expect(await page.locator('#experience h2').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el, '::after').transform).a)).toBe(1)
    expect(new Set(await page.locator('#work .work-row').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)))).toEqual(new Set(['1']))
    expect(new Set(await page.locator('main [data-reveal]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)))).toEqual(new Set(['1']))
  })
})

test.describe('scroll-driven motion without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('is the same: it is CSS alone, and every row of the work list is there once it has scrolled in', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.waitForTimeout(250)
    const rows = await page.locator('#work .work-row').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))
    expect(rows.length).toBe(10)
    expect(new Set(rows)).toEqual(new Set(['1']))
  })
})
