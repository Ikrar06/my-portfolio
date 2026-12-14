import { expect, test, type Locator } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

// The landing page's selection: three featured studies and six more. The other seven are in the index.
const SLUGS = [
  'pokja-ai-rag-assistant', 'sulo', 'nyc-311-data-mining',
  'iconnet-opex-dashboard', 'cirebon-kuring-cafe', 'smartfarm-tonasa',
  'chatbot-pustu', 'absa-financial-news', 'self-driving-car-rl',
]

/** Parts of a figure that are not fully drawn: faint, clipped, moved, or a line not yet drawn to its end. */
const unfinished = (parts: Locator) =>
  parts.evaluateAll((els) =>
    els
      // Only the drawing on screen: a figure also carries the layout for the other width, which is not displayed.
      .filter((el) => el.checkVisibility())
      .filter((el) => {
        const style = getComputedStyle(el)
        const clip = style.clipPath
        // Whole when no side is still cut in: the browser reports the end of a wipe as zero percent plus slack.
        const whole = clip === 'none' || [...clip.matchAll(/([\d.e+-]+)%/g)].every((match) => Math.abs(Number(match[1])) < 0.01)
        const drawn = style.strokeDasharray === 'none' || parseFloat(style.strokeDashoffset) === 0
        const placed = style.transform === 'none' || new DOMMatrixReadOnly(style.transform).isIdentity
        return style.opacity !== '1' || !whole || !drawn || !placed
      })
      .map((el) => `${el.tagName} step ${el.getAttribute('data-step')} ${el.getAttribute('data-draw')}`),
  )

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
    await expect(section).toContainText('Asisten akademik Universitas Hasanuddin')
    await expect(section).toContainText('Lihat semua 16 proyek')
    await expect(section).not.toContainText(en.work.readCaseStudy)
    await expect(section).not.toContainText('Sensor readings become')
  })

  for (const width of [360, 1440] as const) {
    test(`at ${width}px every listed project starts on the same line, and its arrow ends on the same line`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      const rows = page.locator('#work .work-row')
      await expect(rows).toHaveCount(6)
      const edges = await rows.evaluateAll((all) =>
        all.map((row) => ['.work-row-name', '.arrow-slide'].map((part) => Math.round(row.querySelector(part)!.getBoundingClientRect().left)).join(' ')),
      )
      expect(new Set(edges).size).toBe(1)
    })
  }

  test('only Sulo has a picture, the mockup of its case study; the other two are drawn in code', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#work figure')).toHaveCount(2)
    const picture = page.locator('#work img')
    await expect(picture).toHaveCount(1)
    await picture.scrollIntoViewIfNeeded()
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`in the ${colorScheme} every card stands apart from the section it is on`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await page.goto('/')
      const section = await page.locator('#work').evaluate((el) => getComputedStyle(el).backgroundColor)
      const cards = await page.locator('#work .work-card-face').evaluateAll((faces) =>
        faces.map((face) => {
          const style = getComputedStyle(face)
          return { ground: style.backgroundColor, border: style.borderTopWidth, line: style.borderTopColor }
        }),
      )
      const ink = 'rgb(14, 14, 14)'
      const paper = 'rgb(244, 241, 234)'
      expect(section).toBe(colorScheme === 'light' ? paper : ink)
      expect(cards[0].ground).toBe(colorScheme === 'light' ? ink : paper)
      expect(cards[1].ground).toBe('rgb(255, 90, 31)')
      expect(cards[2]).toEqual(
        colorScheme === 'light'
          ? { ground: 'rgb(255, 255, 255)', border: '1px', line: 'rgb(207, 201, 188)' }
          : { ground: 'rgb(26, 25, 23)', border: '1px', line: 'rgb(46, 44, 40)' },
      )
    })
  }

  test('a card lifts under the pointer and its arrow slides ahead; the whole card leads to the case study', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    const card = page.locator('.work-card').nth(1)
    const moved = (selector: string) =>
      card.locator(selector).evaluate((el) => {
        const { m41, m42 } = new DOMMatrixReadOnly(getComputedStyle(el).transform)
        return [m41, m42]
      })
    await card.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 100))
    await card.hover({ position: { x: 40, y: 200 } })
    await expect.poll(() => moved('.work-card-face')).toEqual([0, -4])
    await expect.poll(() => moved('.arrow-slide')).toEqual([6, 0])
    // The lowest pixels of the card are still the card once it has lifted: it never flickers at its edge.
    const box = (await card.boundingBox())!
    await page.mouse.move(box.x + 200, box.y + box.height - 1)
    await page.waitForTimeout(400)
    expect(await moved('.work-card-face')).toEqual([0, -4])
    await page.mouse.move(2, 2)
    await expect.poll(() => moved('.work-card-face')).toEqual([0, 0])
    await card.click({ position: { x: 40, y: 200 } })
    await expect(page).toHaveURL(/\/project\/sulo$/)
  })

  test('a card opens with the scroll from a rounded inset to its whole size, and its picture comes up behind it', async ({ page }) => {
    await page.goto('/')
    const face = page.locator('.work-card-face').nth(1)
    const at = async (share: number) => {
      await face.evaluate((el, share) => window.scrollTo(0, el.parentElement!.getBoundingClientRect().top + window.scrollY - innerHeight * share), share)
      await page.waitForTimeout(150)
      return face.evaluate((el) => {
        const clip = getComputedStyle(el).clipPath
        return { inset: clip === 'none' ? 0 : parseFloat(clip.replace('inset(', '')), pad: parseFloat(getComputedStyle(el).paddingTop) }
      })
    }
    const early = await at(0.9)
    const later = await at(0.7)
    expect(early.inset).toBeGreaterThan(later.inset)
    expect(later.inset).toBeGreaterThan(0)
    // Never deeper than the padding: no word is cut on the way.
    expect(early.inset).toBeLessThanOrEqual(early.pad)
    expect((await at(0.2)).inset).toBe(0)

    const visual = page.locator('.work-card-visual').nth(1)
    const rise = async (share: number) => {
      await visual.evaluate((el, share) => {
        const rest = el.parentElement!.getBoundingClientRect().bottom - (el as HTMLElement).offsetHeight
        window.scrollTo(0, rest + window.scrollY - innerHeight * share)
      }, share)
      await page.waitForTimeout(150)
      return visual.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)
    }
    const low = await rise(0.9)
    expect(low).toBeGreaterThan(15)
    expect(low).toBeLessThanOrEqual(40)
    expect(await rise(0)).toBe(0)
  })

  test('the dot of the assistant’s figure waits at the question, runs to the answer once, and stays there', async ({ page }) => {
    await page.goto('/')
    const figure = page.locator('#work figure').first()
    const run = figure.locator('[data-run]')
    /** How much of the route is still ahead, from 1 at the question to 0 at the answer. */
    const ahead = () => run.evaluate((el) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).m42) / (el as HTMLElement).offsetHeight)
    await expect(figure).toHaveAttribute('data-play', 'armed')
    expect(await ahead()).toBe(1)
    await figure.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const seen: number[] = []
    for (let n = 0; n < 60 && seen.at(-1) !== 0; n += 1) {
      seen.push(await ahead())
      await page.waitForTimeout(50)
    }
    expect(seen.at(-1)).toBe(0)
    expect(seen.filter((value) => value > 0.02 && value < 0.98).length).toBeGreaterThanOrEqual(3)
    expect(seen).toEqual(seen.toSorted((a, b) => b - a))
    await expect(figure).toHaveAttribute('data-play', 'played', { timeout: 8000 })
    expect(await run.evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    expect(await ahead()).toBe(0)
  })

  test('pointing at one complaint lights the five links it has and dims the rest', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.goto('/')
    const entry = page.locator('#work article').nth(2)
    await entry.locator('figure').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(4000)
    // The wide drawing is the one on a laptop; a level or upright link has no area, so it is not picked by visibility.
    const drawing = entry.locator('svg[data-layout="wide"]')
    await drawing.locator('[data-node="1"] [data-node-mark]').hover()
    // The colours change over a moment; they are read once it has passed.
    await page.waitForTimeout(400)
    const strokes = await drawing.locator('[data-link="pair"]').evaluateAll((els) =>
      els.map((el) => ({ mine: (el.getAttribute('data-ends') ?? '').split(' ').includes('1'), stroke: getComputedStyle(el).stroke })),
    )
    const lit = new Set(strokes.filter((link) => link.mine).map((link) => link.stroke))
    const dim = new Set(strokes.filter((link) => !link.mine).map((link) => link.stroke))
    expect(strokes.filter((link) => link.mine)).toHaveLength(5)
    expect(lit.size).toBe(1)
    expect(dim.size).toBe(1)
    expect([...lit][0]).not.toBe([...dim][0])
  })

  test.describe('for a person who asked for less motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('cards and pictures are simply there, nothing lifts or slides, and the dot stands at the answer', async ({ page }) => {
      await page.goto('/')
      const still = () =>
        page.locator('#work').evaluate((section) =>
          ['.work-card-face', '.work-card-visual', '.arrow-slide', '[data-run]', '.work-row'].flatMap((part) =>
            [...section.querySelectorAll(part)].filter((el) => {
              const style = getComputedStyle(el)
              return style.transform !== 'none' || style.clipPath !== 'none' || style.opacity !== '1'
            }).map(() => part),
          ),
        )
      expect(await still()).toEqual([])
      await page.locator('.work-card').first().hover({ position: { x: 40, y: 200 } })
      expect(await still()).toEqual([])
    })
  })

  test('a figure below the fold waits out of sight, draws itself once as it scrolls into view, and is then simply complete', async ({ page }) => {
    await page.goto('/')
    const figure = page.locator('#work figure').nth(1)
    const parts = figure.locator('[data-step]')
    await expect(figure).toHaveAttribute('data-play', 'armed')
    expect(await figure.locator('[data-step]').last().evaluate((el) => getComputedStyle(el).opacity)).toBe('0')

    await figure.scrollIntoViewIfNeeded()
    await expect(figure).toHaveAttribute('data-play', 'entered')
    expect(await parts.last().evaluate((el) => parseFloat(getComputedStyle(el).animationDelay))).toBeGreaterThan(0.1)
    await expect.poll(() => unfinished(parts), { timeout: 6000 }).toEqual([])

    // When the entrance is over nothing is left running, so nothing can start over.
    await expect(figure).toHaveAttribute('data-play', 'played', { timeout: 8000 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await figure.scrollIntoViewIfNeeded()
    await expect(figure).toHaveAttribute('data-play', 'played')
    expect(await parts.last().evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    expect(await unfinished(parts)).toEqual([])
  })

  test('on a touch screen every figure ends up complete once it is on screen', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'the phone profile only')
    await page.goto('/')
    const figures = page.locator('#work figure')
    await expect(figures).toHaveCount(2)
    for (let index = 1; index < 2; index += 1) {
      const figure = figures.nth(index)
      await figure.scrollIntoViewIfNeeded()
      const parts = figure.locator('[data-step]:visible')
      expect(await parts.count()).toBeGreaterThan(3)
      await expect
        .poll(async () => new Set(await parts.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))), { timeout: 3000 })
        .toEqual(new Set(['1']))
    }
  })

  for (const [width, layout] of [[360, 'narrow'], [768, 'wide'], [1024, 'narrow'], [1440, 'wide']] as const) {
    test(`at ${width}px the complaint graph is the ${layout} one, inside its card, with labels of at least 10px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      const shown = await page.locator('#work figure svg[data-layout]').evaluateAll((all) =>
        all.filter((svg) => svg.getClientRects().length > 0).map((svg) => {
          const scale = svg.getBoundingClientRect().width / (svg as SVGSVGElement).viewBox.baseVal.width
          const card = svg.closest('.work-card')!.getBoundingClientRect()
          const texts = [...svg.querySelectorAll('text')].map((text) => ({ size: parseFloat(getComputedStyle(text).fontSize) * scale, box: text.getBoundingClientRect() }))
          return {
            layout: svg.getAttribute('data-layout'),
            small: texts.filter(({ size }) => size < 10).length,
            outside: texts.filter(({ box }) => box.left < card.left || box.right > card.right).length,
          }
        }),
      )
      expect(shown).toEqual([{ layout, small: 0, outside: 0 }])
    })
  }

  test('a picture has come to rest by the time all of it is on screen, so it never runs into the foot of its card', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    for (const index of [0, 1, 2]) {
      const visual = page.locator('.work-card-visual').nth(index)
      await visual.evaluate((el: HTMLElement) => {
        let top = 0
        for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop
        window.scrollTo(0, top + el.offsetHeight - innerHeight + 2)
      })
      await page.waitForTimeout(150)
      expect(await visual.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42), `card ${index + 1}`).toBe(0)
    }
  })

  for (const reach of ['pointer', 'keyboard'] as const) {
    test(`a list row fills with the brand orange from the left under the ${reach}, in ink, and its arrow slides`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
      await page.goto('/')
      const row = page.getByRole('list', { name: en.work.moreLabel }).getByRole('link').first()
      const fill = () =>
        row.evaluate((el) => {
          const style = getComputedStyle(el, '::before')
          return { colour: style.backgroundColor, width: new DOMMatrixReadOnly(style.transform).a, from: style.transformOrigin.split(' ')[0], lasts: style.transitionDuration }
        })
      expect(await fill()).toEqual({ colour: 'rgb(255, 90, 31)', width: 0, from: '0px', lasts: '0.22s' })
      await row.scrollIntoViewIfNeeded()
      if (reach === 'pointer') await row.hover()
      else {
        await page.locator('.work-card').last().getByRole('link').last().focus()
        await page.keyboard.press('Tab')
        await expect(row).toBeFocused()
      }
      await expect.poll(async () => (await fill()).width).toBe(1)
      await expect
        .poll(() => row.evaluate((el) => [...new Set([...el.querySelectorAll(':scope > *, [data-chip]')].map((part) => getComputedStyle(part).color))]))
        .toEqual(['rgb(14, 14, 14)'])
      await expect.poll(() => row.locator('.arrow-slide').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)).toBe(6)
    })
  }

  test('no middle dot separates anything in the section, in either language', async ({ page }) => {
    for (const path of ['/', '/id']) {
      await page.goto(path)
      expect(await page.locator('#work').textContent()).not.toContain('·')
    }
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

  test('still shows every project link, both figures and the mockup', async ({ page }) => {
    await page.goto('/')
    const section = page.locator('#work')
    for (const slug of SLUGS) await expect(section.locator(`a[href="/project/${slug}"]`).first(), slug).toBeVisible()
    const figures = section.locator('figure')
    await expect(figures).toHaveCount(2)
    await expect(section.locator('img')).toBeVisible()
    for (let i = 0; i < 2; i += 1) {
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
    const figure = page.locator('#work figure').nth(1)
    await expect(figure).toHaveAttribute('data-play', 'shown')
    expect(await figure.locator('[data-step]:visible').last().evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    const entry = page.locator('#work article').nth(2)
    await entry.hover()
    const delays = await entry.locator('[data-step]:visible').evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).animationDelay)))
    expect(Math.max(...delays)).toBeLessThanOrEqual(0.01)
  })
})
