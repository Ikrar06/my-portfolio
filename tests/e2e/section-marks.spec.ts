import { expect, test, type Page } from '@playwright/test'

const SECTIONS = ['work', 'experience', 'about', 'leadership', 'contact'] as const
const readSection = async (page: Page, id: string) => {
  await page.locator(`#${id}`).evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: 'instant' }))
}

/** What each marker shows: its number, a star, or nothing. */
const shown = (page: Page) =>
  page.locator('.section-mark').evaluateAll((marks) =>
    marks.map((mark) => {
      const number = mark.querySelector('text')
      if (number && getComputedStyle(number).visibility === 'visible') return number.textContent
      return mark.querySelector('.sel-star') ? '*' : ''
    }),
  )

/** Where a section's marker stands by its title, and by the capitals of the title's first line. */
const places = (page: Page) =>
  page.locator('main .section-title').evaluateAll((titles) =>
    titles.map((title) => {
      const mark = title.parentElement!.querySelector<HTMLElement>('.section-mark')!
      const column = title.closest('.page-column')!
      const size = parseFloat(getComputedStyle(title).fontSize)
      const probe = document.createElement('span')
      probe.style.cssText = 'display:inline-block;width:0;height:0'
      title.firstElementChild!.prepend(probe)
      const baseline = probe.getBoundingClientRect().bottom
      probe.remove()
      const box = title.getBoundingClientRect()
      const svg = mark.querySelector('svg')!.getBoundingClientRect()
      mark.style.display = 'none'
      const alone = title.getBoundingClientRect()
      mark.style.display = ''
      return {
        shift: box.left - column.getBoundingClientRect().left - parseFloat(getComputedStyle(column).paddingLeft),
        sameBreaks: alone.height === box.height && alone.left === box.left,
        left: svg.left,
        beside: box.left - svg.right,
        above: box.top - svg.bottom,
        height: svg.height,
        share: svg.height / (0.71 * size),
        offMiddle: (svg.top + svg.bottom) / 2 - (baseline - 0.355 * size),
      }
    }),
  )

test.describe('the markers beside the section titles', () => {
  test('are empty before their section, run as it comes in, and then keep their number', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect.poll(() => shown(page)).toEqual(['', '', '', '', ''])
    await readSection(page, 'work')
    await expect.poll(async () => (await shown(page))[0], { intervals: [30] }).toBe('*')
    await expect.poll(async () => (await shown(page))[0], { timeout: 4000 }).toBe('1')
    for (const [index, id] of SECTIONS.entries()) {
      await readSection(page, id)
      await expect.poll(async () => (await shown(page))[index], { timeout: 5000 }).toBe(String(index + 1))
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await readSection(page, 'work')
    // Once a number, always a number: never a star again.
    for (let i = 0; i < 10; i += 1) {
      expect(await shown(page)).toEqual(['1', '2', '3', '4', '5'])
      await page.waitForTimeout(100)
    }
  })

  test('a section the page opens at shows the star before its number, never the number first', async ({ page }) => {
    await page.addInitScript(() => {
      const seen: string[] = []
      Object.assign(window, { seenMarks: seen })
      const look = () => {
        const mark = document.querySelector('#work .section-mark')
        const number = mark?.querySelector('text')
        // The server's phase is left out: the page may be painted before its scripts have run.
        if (mark && mark.getAttribute('data-phase') !== 'server') {
          const now = number && getComputedStyle(number).visibility === 'visible' ? '1' : mark.querySelector('.sel-star') ? '*' : ''
          if (seen.at(-1) !== now) seen.push(now)
        }
        requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    })
    await page.goto('/#work')
    await expect(page.locator('#work .section-mark')).toHaveAttribute('data-phase', 'done', { timeout: 5000 })
    await expect(page.locator('#work .section-mark text')).toBeVisible()
    await page.waitForTimeout(400)
    const seen = await page.evaluate(() => (window as unknown as { seenMarks: string[] }).seenMarks)
    expect(seen.filter(Boolean)).toEqual(['*', '1'])
  })

  for (const [name, go] of [
    ['a press on Contact in the header', async (page: Page) => { await page.goto('/'); await page.waitForTimeout(400); await page.locator('header a[href$="#contact"]').click() }],
    ['a page opened at its last section', async (page: Page) => { await page.goto('/#contact') }],
  ] as const) {
    test(`${name} leaves no empty marker above, and no star in one that was passed`, async ({ page }) => {
      await go(page)
      const passed = page.locator('.section-mark').nth(0)
      await expect(passed).toHaveAttribute('data-phase', 'done', { timeout: 1000 })
      expect((await shown(page)).slice(0, 4)).toEqual(['1', '2', '3', '4'])
      await expect.poll(async () => (await shown(page))[4], { timeout: 5000 }).toBe('5')
      await page.evaluate(() => window.scrollBy({ top: -1500, behavior: 'instant' }))
      for (let i = 0; i < 5; i += 1) {
        expect(await shown(page)).toEqual(['1', '2', '3', '4', '5'])
        await page.waitForTimeout(60)
      }
    })
  }

  test('are signal once reached, and have no eyes', async ({ page }) => {
    await page.goto('/')
    const colour = 'rgb(255, 90, 31)'
    for (const id of ['work', 'contact']) {
      await readSection(page, id)
      const mark = page.locator(`#${id} .section-mark`)
      await expect(mark).toHaveAttribute('data-phase', 'done', { timeout: 5000 })
      expect(await mark.locator('path').first().evaluate((el) => getComputedStyle(el).stroke)).toBe(colour)
      await expect(mark.locator('text')).toHaveCSS('fill', colour)
    }
    await expect(page.locator('.section-mark .sel-lids')).toHaveCount(0)
  })

  test('lead nowhere, and the hero has none', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.section-mark')).toHaveCount(5)
    await expect(page.locator('#intro .section-mark')).toHaveCount(0)
    await expect(page.locator('a .section-mark, .section-mark a, .section-mark button, nav .section-mark')).toHaveCount(0)
  })

  for (const path of ['/', '/id']) {
    test(`${path}: hang in the margin where it holds them, in the middle of the capitals, and the title does not move`, async ({ page }) => {
      for (const width of [1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        for (const place of await places(page)) {
          expect(Math.abs(place.shift), `${width}`).toBeLessThan(0.1)
          expect(place.sameBreaks).toBe(true)
          expect(place.beside).toBeCloseTo(24, 0)
          expect(Math.abs(place.offMiddle)).toBeLessThan(0.5)
          expect(place.share).toBeCloseTo(0.6, 2)
          expect(place.left).toBeGreaterThan(0)
        }
      }
    })

    test(`${path}: have a line of their own above the title everywhere else`, async ({ page }) => {
      for (const width of [320, 390, 768, 1024, 1100]) {
        await page.setViewportSize({ width, height: 844 })
        await page.goto(path)
        for (const place of await places(page)) {
          expect(Math.abs(place.shift), `${width}`).toBeLessThan(0.1)
          expect(place.sameBreaks).toBe(true)
          expect(place.above).toBeCloseTo(12, 0)
          expect(place.height).toBeCloseTo(28, 1)
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
      }
    })
  }

  test.describe('for a person who asked for less motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('are numbers from the start', async ({ page }) => {
      await page.goto('/')
      for (let i = 0; i < 10; i += 1) {
        expect(await shown(page)).toEqual(['1', '2', '3', '4', '5'])
        await page.waitForTimeout(50)
      }
    })
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('are numbers too', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('.section-mark text')).toHaveText(['1', '2', '3', '4', '5'])
      await expect(page.locator('.section-mark text').first()).toBeVisible()
    })
  })
})

test.describe('one block slides over the one before it', () => {
  test('its edge is round as it rises and straight once it has reached the top', async ({ page }) => {
    await page.goto('/')
    test.skip(!(await page.evaluate(() => CSS.supports('animation-timeline: view()'))), 'no scroll-driven animations: the edge stays round')
    const radius = () => page.locator('#experience').evaluate((el) => Math.round(parseFloat(getComputedStyle(el).clipPath.match(/round ([\d.]+)px/)?.[1] ?? '0')))
    const put = (share: number) => page.locator('#experience').evaluate((el, s) => window.scrollTo(0, (el as HTMLElement).offsetTop - innerHeight * s), share)
    const whole = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--radius-card')))
    await put(0.95)
    await expect.poll(radius).toBeGreaterThan(whole * 0.7)
    await put(0.5)
    await expect.poll(async () => Math.abs((await radius()) - whole / 2)).toBeLessThan(6)
    await put(0)
    await expect.poll(radius).toBe(0)
  })

  test.describe('for a person who asked for less motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('no edge follows the scroll', async ({ page }) => {
      await page.goto('/')
      const edge = await page.locator('#contact').evaluate((el) => ({ name: getComputedStyle(el).animationName, clip: getComputedStyle(el).clipPath }))
      // What is left is a change of colour under the header, which moves nothing.
      expect(edge).toEqual({ name: 'leave', clip: expect.stringMatching(/^inset\(0px round (28px 28px|16px 16px) 0px 0px\)$/) })
    })
  })
})

test.describe('under the header', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      test(`no block leaves a line of another colour as it goes (${colorScheme}, ${reducedMotion})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion })
        for (const [width, height] of [[1440, 900], [375, 667]] as const) {
          await page.setViewportSize({ width, height })
          await page.goto('/')
          test.skip(!(await page.evaluate(() => CSS.supports('animation-timeline: view()'))), 'no scroll-driven animations')
          for (const next of ['work', 'about', 'contact']) {
            for (const left of [1, 4, 8]) {
              // So much of the block before it is still to be seen between the header and the next one.
              await page.evaluate(([id, rest]) => window.scrollTo({ top: document.getElementById(String(id))!.offsetTop - 56 - Number(rest), behavior: 'instant' }), [next, left] as const)
              await page.waitForTimeout(80)
              const seen = await page.evaluate((id) => {
                const block = document.getElementById(id)!
                const before = id === 'work' ? document.querySelector('#intro > [data-sweep]')! : block.previousElementSibling!
                const header = document.querySelector('.site-header')!
                return { header: getComputedStyle(header).backgroundColor, line: getComputedStyle(before).backgroundColor, gap: block.getBoundingClientRect().top - header.getBoundingClientRect().bottom }
              }, next)
              // A block can begin on half a pixel, as its heights add up, while the window scrolls by whole ones:
              // the gap is the one asked for, give or take that half.
              expect(Math.abs(seen.gap - left)).toBeLessThanOrEqual(0.5)
              expect(seen.line, `${width} ${next} ${left}`).toBe(seen.header)
              expect(seen.header).toMatch(/^rgb\(/)
            }
          }
        }
      })
    }
  }
})
