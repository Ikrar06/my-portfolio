import { expect, test, type Page } from '@playwright/test'
import { ANSWERED_ROUND as ROUND } from '../../components/scene/assistant-pose'
import en from '../../messages/en.json'

const scene = (page: Page) => page.locator('[data-scene="assistant"]')
const seen = (page: Page, part: string) => scene(page).locator(`[data-part="${part}"]`).evaluate((el) => Number(getComputedStyle(el).opacity))
const bring = (page: Page) => scene(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
/** Everything the scene writes, so two moments can be compared. The server and the browser write a move along one axis differently. */
const pose = (page: Page) =>
  scene(page).evaluate((el) =>
    [...el.querySelectorAll<HTMLElement | SVGElement>('[data-part]')]
      .map((part) => `${part.getAttribute('transform')};${part.getAttribute('opacity')};${part.getAttribute('stroke-dashoffset')};${part.style.cssText.replaceAll(', 0px)', ')')}`)
      .join('|'),
  )
/** In the first round the answer is written at 11 s; the second, stopped, round has its stamp at 18 s. */
const ANSWERED = 11
const STOPPED = 18

test.describe('the assistant’s scene', () => {
  test('names the six layers as before and keeps what it plays out of the way of a screen reader', async ({ page }) => {
    await page.goto(`/?t=${ANSWERED}`)
    const layers = page.getByRole('list', { name: en.work.figures.pipeline.label }).getByRole('listitem')
    await expect(layers).toHaveCount(6)
    expect((await layers.allInnerTexts()).map((text, index) => text.includes(en.work.figures.pipeline.steps[index]))).toEqual(Array(6).fill(true))
    for (const part of ['ask-answered', 'ask-stopped', 'reply', 'stamp']) await expect(scene(page).locator(`[data-part="${part}"]`)).toHaveAttribute('aria-hidden', 'true')
    await expect(scene(page).locator('svg')).toHaveAttribute('aria-hidden', 'true')
    await expect(scene(page).locator('.scene-captions')).toHaveAttribute('aria-hidden', 'true')
  })

  test('stands at the moment in the address, the same every time, answered or blocked', async ({ page }) => {
    await page.goto(`/?t=${ANSWERED}`)
    await bring(page)
    const first = await pose(page)
    await page.waitForTimeout(400)
    expect(await pose(page)).toBe(first)
    await page.reload()
    await expect.poll(() => pose(page)).toBe(first)
    expect([await seen(page, 'reply'), await seen(page, 'lit-6'), await seen(page, 'strike'), await seen(page, 'stamp')]).toEqual([1, 1, 1, 0])
    // The layer that was passed by stays unlit: it has no lit face at all, and its name is fainter than the others.
    expect(await seen(page, 'row-3')).toBeLessThan(await seen(page, 'row-2'))
    await page.goto(`/?t=${STOPPED}`)
    await expect.poll(() => seen(page, 'stamp')).toBe(1)
    expect([await seen(page, 'reply'), await seen(page, 'lit-2'), await seen(page, 'lit-6')]).toEqual([0, 0, 0])
  })

  test('types the question of the round that is playing, and only that one', async ({ page }) => {
    await page.goto('/?t=1.4')
    await expect.poll(() => seen(page, 'ask-answered')).toBe(1)
    expect(await seen(page, 'ask-stopped')).toBe(0)
    const typed = () => scene(page).locator('[data-part="ask-answered"] [data-letter]').evaluateAll((letters) => letters.filter((letter) => (letter as HTMLElement).style.opacity === '1').length)
    expect(await typed()).toBe('When is the tuition deadline?'.length)
    await page.goto('/?t=0.7')
    // As the page is sent the whole question stands there, so wait for the script to set it back to this moment.
    await expect.poll(typed).toBeLessThan('When is the tuition deadline?'.length)
    expect(await typed()).toBeGreaterThan(0)
  })

  test('has its caret right after the last letter that shows, in both languages and both rounds', async ({ page }) => {
    /** The letters that show, and how far after the last of them the caret begins, in the width of the caret. */
    const caret = (round: string) =>
      scene(page).locator(`[data-part="ask-${round}"]`).evaluate((ask) => {
        const letters = [...ask.querySelectorAll<HTMLElement>('[data-letter]')].filter((letter) => letter.style.opacity === '1')
        const stops = [...ask.querySelectorAll<HTMLElement>('[data-caret]')]
        const drawn = stops.map((stop) => {
          const { left, marginLeft, width, content } = getComputedStyle(stop, '::after')
          return content === 'none' ? NaN : (stop.offsetLeft + parseFloat(left) + parseFloat(marginLeft) - (letters.at(-1)!.offsetLeft + letters.at(-1)!.offsetWidth)) / parseFloat(width)
        })
        return { letters: letters.length, drawn }
      })
    for (const path of ['/', '/id']) {
      for (const [round, from] of [['answered', 0], ['stopped', ROUND]] as const) {
        const counts: number[] = []
        for (const t of [0.6, 0.9, 1.1, 1.5]) {
          await page.goto(`${path}?t=${from + t}`)
          // As the page is sent no caret stands anywhere: it comes with the script.
          await expect.poll(async () => (await caret(round)).drawn.length).toBe(1)
          const { letters, drawn } = await caret(round)
          expect(drawn[0], `${path} ${round} at ${t}`).toBeGreaterThanOrEqual(0)
          expect(drawn[0], `${path} ${round} at ${t}`).toBeLessThanOrEqual(1.5)
          counts.push(letters)
        }
        expect(counts).toEqual([...new Set(counts)].sort((a, b) => a - b))
      }
    }
  })

  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    test(`at ${width}px the ball stays in view and nothing set in type leaves the card`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const path of ['/', '/id']) {
        for (const t of [1.4, 2.6, 4.7, 5.3, 6.5, 8.6, ANSWERED, 16.4, STOPPED]) {
          await page.goto(`${path}?t=${t}`)
          await expect.poll(() => seen(page, 'stage')).toBe(1)
          await page.evaluate(() => document.fonts.ready)
          const found = await scene(page).evaluate((el) => {
            const box = el.getBoundingClientRect()
            const card = el.closest('.work-card')!.getBoundingClientRect()
            const shown = (part: Element) => Number(getComputedStyle(part).opacity) > 0.05 && part.getBoundingClientRect().width > 1
            const out = [...el.querySelectorAll('.scene-stage > :not(svg):not(ol):not(.scene-captions), .scene-caption, .scene-legend li')]
              .filter(shown)
              .filter((part) => {
                const { left, right, top, bottom } = part.getBoundingClientRect()
                return left < card.left + 4 || right > card.right - 4 || top < box.top - 1 || bottom > box.bottom + 1
              })
              .map((part) => part.getAttribute('data-part'))
            const ball = el.querySelector('[data-part="ball"]')!
            const { left, right, top, bottom } = ball.getBoundingClientRect()
            const lost = shown(ball) && (left < box.left || right > box.right || top < box.top || bottom > box.bottom)
            return { out, lost }
          })
          expect(found, `${path} at ${t}`).toEqual({ out: [], lost: false })
        }
      }
    })
  }

  test('waits as the whole picture, plays only while it is on screen and is that picture again when it comes back', async ({ page }) => {
    await page.goto('/')
    // It is never empty: as the page is sent, and once the script has it, it stands answered.
    expect(await seen(page, 'reply')).toBe(1)
    const start = await pose(page)
    await page.waitForTimeout(500)
    expect(await pose(page)).toBe(start)
    expect(await seen(page, 'reply')).toBe(1)
    await bring(page)
    // The rest of that round plays out, and the next one begins with a question that has no answer yet.
    await expect.poll(() => seen(page, 'reply'), { timeout: 12_000 }).toBe(0)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await expect.poll(() => pose(page)).toBe(start)
  })

  test.describe('with less motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('is one whole, quiet picture: the machine, its layers and the answer', async ({ page }) => {
      await page.goto('/')
      await bring(page)
      const first = await pose(page)
      await page.waitForTimeout(600)
      expect(await pose(page)).toBe(first)
      expect([await seen(page, 'ask-answered'), await seen(page, 'reply'), await seen(page, 'row-0'), await seen(page, 'stamp')]).toEqual([0, 1, 1, 0])
    })
  })
})

const part = (page: Page, which: string, name: string) => page.locator(`[data-scene="${which}"] [data-part="${name}"]`)
const opacity = (page: Page, which: string, name: string) => part(page, which, name).evaluate((el) => Number(getComputedStyle(el).opacity))
/** Everything a scene writes, so two moments can be compared. The server and the browser write a move along one axis differently. */
const written = (page: Page, which: string) =>
  page.locator(`[data-scene="${which}"]`).evaluate((el) =>
    [...el.querySelectorAll<HTMLElement | SVGElement>('[data-part]')]
      .map((piece) => `${piece.getAttribute('transform')};${piece.getAttribute('opacity')};${piece.getAttribute('stroke-dashoffset')};${piece.style.cssText.replace(/, 0(px|%)\)/g, ')')};${piece.dataset.part === 'count-text' ? piece.textContent : ''}`)
      .join('|'),
  )

// NYC 311 left the landing page's cards for its list; its case study still opens with the scene.
const NYC = '/project/nyc-311-data-mining'

test.describe('the scene of NYC 311', () => {
  test('is one picture to a screen reader, in the words its figure had, and shows only what the study found', async ({ page }) => {
    await page.goto(`${NYC}?t=9`)
    const scene = page.getByRole('img', { name: en.work.figures.nyc.alt })
    await expect(scene).toHaveAttribute('data-scene', 'complaints')
    const shown = (await scene.locator('.scene-name, .scene-lift, .scene-count-chip').allInnerTexts()).map((text) => text.trim())
    expect(shown).toEqual(['Heat/Hot Water', 'Unsanitary Condition', 'Plumbing', 'Paint/Plaster', 'Water Leak', 'Door/Window', en.work.figures.nyc.strongest, '12 to 44x'])
    expect(await scene.locator('text').count()).toBe(0)
  })

  test('counts up to the range and stands at the moment in the address', async ({ page }) => {
    await page.goto(`${NYC}?t=7.6`)
    await expect(part(page, 'complaints', 'count-text')).not.toHaveText('12 to 44x')
    await expect(part(page, 'complaints', 'count-text')).toHaveText(/^\d+ to \d+x$/)
    const first = await written(page, 'complaints')
    await page.waitForTimeout(400)
    expect(await written(page, 'complaints')).toBe(first)
    await page.goto(`/id${NYC}?t=9`)
    await expect(part(page, 'complaints', 'count-text')).toHaveText('12 hingga 44x')
    expect([await opacity(page, 'complaints', 'lift'), await opacity(page, 'complaints', 'marked-1'), await opacity(page, 'complaints', 'name-0')]).toEqual([1, 1, 1])
  })

  for (const width of [320, 390, 768, 1440]) {
    test(`at ${width}px no name, and neither number, leaves the scene or lies over another`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const path of [NYC, `/id${NYC}`]) {
        await page.goto(`${path}?t=9`)
        await page.evaluate(() => document.fonts.ready)
        const found = await page.locator('[data-scene="complaints"]').evaluate((el) => {
          const frame = el.getBoundingClientRect()
          const boxes = [...el.querySelectorAll('.scene-name, .scene-lift, .scene-count-chip')].map((piece) => piece.getBoundingClientRect())
          const out = boxes.filter((box) => box.left < frame.left - 1 || box.right > frame.right + 1 || box.top < frame.top - 1 || box.bottom > frame.bottom + 1).length
          const over = boxes.filter((a, i) => boxes.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)).length
          return { out, over, small: [...el.querySelectorAll('.scene-name')].filter((piece) => parseFloat(getComputedStyle(piece).fontSize) < 11.5).length }
        })
        expect(found, path).toEqual({ out: 0, over: 0, small: 0 })
      }
    })
  }
})

test.describe('the scene of Sulo', () => {
  test('draws three campus sites, Sulo and its three forms, and opens on the mockup, the one part of it that is told to a screen reader', async ({ page }) => {
    await page.goto('/?t=7.7')
    const scene = page.locator('[data-scene="sulo"]')
    expect((await scene.locator('.scene-name').allInnerTexts()).map((text) => text.trim())).toEqual(['Sulo', 'SIKOLA', 'NEOSIA', 'Sipakamase', ...en.work.figures.sulo.apps])
    await expect(scene.locator('.scene-diagram')).toHaveAttribute('aria-hidden', 'true')
    expect([await opacity(page, 'sulo', 'diagram'), await opacity(page, 'sulo', 'photo'), await opacity(page, 'sulo', 'lit-2')]).toEqual([1, 0, 1])
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const over = await scene.evaluate((el) => {
        const boxes = [...el.querySelectorAll('.scene-name')].map((piece) => piece.getBoundingClientRect())
        return boxes.filter((a, i) => boxes.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)).length
      })
      expect(over, `names lying over each other at ${width}px`).toBe(0)
    }
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/?t=3.4')
    await expect(part(page, 'sulo', 'campus')).toHaveText('Universitas Hasanuddin')
    expect([await opacity(page, 'sulo', 'campus'), await opacity(page, 'sulo', 'site-0')]).toEqual([1, 0])
    await page.goto('/?t=0')
    expect([await opacity(page, 'sulo', 'diagram'), await opacity(page, 'sulo', 'photo')]).toEqual([0, 1])
    await expect(scene.getByRole('img')).toHaveCount(1)
    const [frame, picture] = [await scene.boundingBox(), await scene.locator('img').boundingBox()]
    expect(Math.abs(picture!.width - frame!.width)).toBeLessThan(frame!.width * 0.02)
  })
})

test.describe('the scene of Tabe Lontara', () => {
  /** The voice, each kind of stop on the street, the form and the word that goes on to the phone. */
  const MOMENTS = [3.6, 4.6, 4.9, 5.6, 6.2, 7.5, 8, 8.9, 9.7]

  test('follows a complaint past the agent and its steps, the officer and the draft, and opens on two real screens, the only part told to a screen reader', async ({ page }) => {
    await page.goto('/?t=7')
    const scene = page.locator('[data-scene="tabe-lontara"]')
    expect((await scene.locator('.scene-name').allTextContents()).map((text) => text.trim()).sort()).toEqual(['Category', 'Citizen', 'Lontara+ draft', 'Merge', 'Officer', 'Tabe Lontara', 'Urgency', 'Ward'])
    await expect(part(page, 'tabe-lontara', 'code')).toHaveText('TL-7661')
    for (const drawing of ['.scene-diagram', '.tabe-front']) await expect(scene.locator(drawing)).toHaveAttribute('aria-hidden', 'true')
    expect([await opacity(page, 'tabe-lontara', 'diagram'), await opacity(page, 'tabe-lontara', 'mark-2'), await opacity(page, 'tabe-lontara', 'check')]).toEqual([1, 1, 0])
    await page.goto('/?t=0')
    expect([await opacity(page, 'tabe-lontara', 'diagram'), await opacity(page, 'tabe-lontara', 'shot-0'), await opacity(page, 'tabe-lontara', 'shot-1')]).toEqual([0, 1, 1])
    await expect(scene.getByRole('img')).toHaveCount(2)
  })

  for (const width of [320, 390, 1440]) {
    test(`at ${width}px no name is cut by the frame or lies over another, a phone or the complaint, wherever the camera is`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const path of ['/', '/id']) {
        for (const t of MOMENTS) {
          await page.goto(`${path}?t=${t}`)
          await page.evaluate(() => document.fonts.ready)
          // As the server sends it the scene stands at its opening picture: wait for the moment that was asked for.
          await expect.poll(() => opacity(page, 'tabe-lontara', 'diagram')).toBeGreaterThan(0)
          const found = await page.locator('[data-scene="tabe-lontara"]').evaluate((el) => {
            const frame = el.getBoundingClientRect()
            const boxes = (selector: string) => [...el.querySelectorAll(selector)].filter((piece) => Number(getComputedStyle(piece).opacity) > 0.25).map((piece) => piece.getBoundingClientRect())
            const meet = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
            const names = boxes('.scene-name, .tabe-code')
            return {
              out: names.filter((box) => box.left < frame.left - 1 || box.right > frame.right + 1 || box.top < frame.top - 1 || box.bottom > frame.bottom + 1).length,
              over: names.filter((a, i) => names.some((b, j) => j > i && meet(a, b)) || boxes('.tabe-shot, [data-part="bubble"]').some((b) => meet(a, b))).length,
            }
          })
          expect(found, `${path} at ${t}`).toEqual({ out: 0, over: 0 })
        }
      }
    })
  }
})

test.describe('every scene, for a person who asked for less motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('is its last picture and does not move', async ({ page }) => {
    await page.goto('/')
    for (const which of ['tabe-lontara', 'sulo']) {
      await page.locator(`[data-scene="${which}"]`).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const first = await written(page, which)
      await page.waitForTimeout(600)
      expect(await written(page, which), which).toBe(first)
    }
    expect([await opacity(page, 'tabe-lontara', 'shot-1'), await opacity(page, 'tabe-lontara', 'diagram'), await opacity(page, 'sulo', 'photo'), await opacity(page, 'sulo', 'diagram')]).toEqual([1, 0, 1, 0])
    await page.goto(NYC)
    const first = await written(page, 'complaints')
    await page.waitForTimeout(600)
    expect(await written(page, 'complaints')).toBe(first)
    expect(await opacity(page, 'complaints', 'count')).toBe(1)
    await expect(part(page, 'complaints', 'count-text')).toHaveText('12 to 44x')
  })
})

test.describe('the button that pauses a scene', () => {
  const button = (page: Page, name: string, does: 'pause' | 'play') => page.getByRole('button', { name: `${en.scene[does]}: ${name}` })

  test('stops the scene of its own card, over the link that covers it, and lets it go on again', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-scene="tabe-lontara"]').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const first = await written(page, 'tabe-lontara')
    await expect.poll(() => written(page, 'tabe-lontara'), { timeout: 5000 }).not.toBe(first)
    await button(page, 'Tabe Lontara', 'pause').click()
    await expect(page).toHaveURL(/\/$/)
    // Taken off the card, the pointer lets it straighten before it is compared.
    await page.mouse.move(1, 1)
    const held = await written(page, 'tabe-lontara')
    await page.waitForTimeout(700)
    expect(await written(page, 'tabe-lontara')).toBe(held)
    await button(page, 'Tabe Lontara', 'play').click()
    await expect.poll(() => written(page, 'tabe-lontara')).not.toBe(held)
    await expect(button(page, 'Sulo', 'pause')).toHaveCount(1)
  })

  for (const width of [320, 390, 768, 1024, 1440]) {
    test(`at ${width}px it is inside its card, large enough to hit, and lies over nothing that is drawn or written`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const [path, moment] of [['/', 7.7], ['/id', 7.7], ['/project/sulo', 7.7], ['/id/project/sulo', 0], ['/project/tabe-lontara', 0]] as const) {
        await page.goto(`${path}?t=${moment}`)
        await page.evaluate(() => document.fonts.ready)
        const found = await page.evaluate(() =>
          [...document.querySelectorAll('.scene-hold')].map((hold) => {
            const at = hold.getBoundingClientRect()
            const card = hold.closest('[data-holds], figure')!
            const frame = card.getBoundingClientRect()
            const over = [...card.querySelectorAll('.scene-name, .tabe-shot, .scene-photo, .scene-legend li, .work-card-year, a:not(.work-card-link), .award-badge, .chip, h3, figcaption:not(.figure-foot), .figure-foot > span')]
              .filter((el) => Number(getComputedStyle(el).opacity) > 0.05)
              .map((el) => {
                const { left, right, top, bottom, width, height } = el.getBoundingClientRect()
                // The upper right corner of Sulo's picture is empty: the phone in it begins lower.
                return { left, right, top: el.matches('.scene-photo') ? top + height * 0.12 : top, bottom, width }
              })
              .filter((box) => box.width > 1 && box.left < at.right - 1 && at.left < box.right - 1 && box.top < at.bottom - 1 && at.top < box.bottom - 1).length
            const hit = parseFloat(getComputedStyle(hold, '::after').width)
            return { inside: at.left >= frame.left && at.right <= frame.right && at.top >= frame.top && at.bottom <= frame.bottom + 1, over, hit: hit >= 43 }
          }),
        )
        expect(found.length, path).toBeGreaterThan(0)
        for (const one of found) expect(one, `${path} at ${moment}`).toEqual({ inside: true, over: 0, hit: true })
      }
    })
  }

  test.describe('with less motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('is not there, since nothing plays', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('.scene-hold').first()).toBeHidden()
      expect(await page.getByRole('button', { name: new RegExp(en.scene.pause) }).count()).toBe(0)
    })
  })
})

test.describe('every scene, while it plays', () => {
  test('moves only while it is on screen', async ({ page }) => {
    await page.goto('/')
    for (const which of ['tabe-lontara', 'sulo']) {
      const before = await written(page, which)
      await page.waitForTimeout(400)
      expect(await written(page, which), `${which} is below the fold`).toBe(before)
      // It waits as the real thing, so nobody meets an empty card.
      expect(await opacity(page, which, which === 'sulo' ? 'photo' : 'shot-1')).toBe(1)
      await page.locator(`[data-scene="${which}"]`).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await expect.poll(() => written(page, which), { timeout: 4000 }).not.toBe(before)
    }
  })

  for (const which of ['assistant', 'sulo', 'tabe-lontara']) {
    test(`${which} lays its drawing out no more than once a frame`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'measured once, on the laptop profile of Chromium')
      // Sel blinks at random moments, and a blink lays its own drawing out. That is not the cost of a scene.
      await page.addInitScript(() => {
        const animate = Element.prototype.animate
        Element.prototype.animate = function (...args) {
          return animate.apply(this.classList.contains('sel-lids') ? document.createElement('i') : this, args)
        }
      })
      await page.goto('/')
      await page.locator(`[data-scene="${which}"]`).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await page.waitForTimeout(2500)
      const client = await page.context().newCDPSession(page)
      await client.send('Performance.enable')
      const metric = async (name: string) => (await client.send('Performance.getMetrics')).metrics.find((entry) => entry.name === name)!.value
      const before = { layouts: await metric('LayoutCount'), spent: await metric('LayoutDuration') }
      const frames = await page.evaluate(async () => {
        for (let n = 0; n < 240; n += 1) await new Promise((done) => requestAnimationFrame(done))
        return 240
      })
      // A drawing is laid out when a part of it moves, which is once for a frame however many parts moved, and it is cheap.
      expect((await metric('LayoutCount')) - before.layouts).toBeLessThanOrEqual(frames + 4)
      expect((((await metric('LayoutDuration')) - before.spent) * 1000) / frames).toBeLessThan(1)
    })
  }
})
