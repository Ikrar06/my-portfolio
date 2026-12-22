import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

// Eight of its screens are in the gallery: wide and upright ones.
const STUDY = '/project/sulo'
const shot = (page: Page, index: number) => page.locator('[data-gallery="final"] a[data-shot]').nth(index)
const dialog = (page: Page) => page.locator('dialog.lightbox')

/** Presses an image of the gallery, and says where the page stood at that moment: Playwright may scroll by itself before it presses. */
const open = async (page: Page, index: number, path = STUDY) => {
  await page.goto(path, { waitUntil: 'load' })
  await shot(page, index).evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
  // The strip is in charge of its own buttons once the page is interactive, and so is the lightbox.
  await expect(page.locator('[data-gallery="final"] [data-strip][data-enhanced]')).toBeVisible()
  await shot(page, index).evaluate((el) => el.addEventListener('click', () => el.setAttribute('data-pressed-at', String(scrollY)), { once: true }))
  await shot(page, index).click()
  await expect(dialog(page)).toBeVisible()
  return Number(await shot(page, index).getAttribute('data-pressed-at'))
}
const settled = (page: Page) => expect.poll(() => page.evaluate(() => document.getAnimations().filter((one) => ((one.effect as KeyframeEffect).target as Element | null)?.closest('.lightbox')).length)).toBe(0)

/** A finger takes a few frames: the picture is drawn where it was dragged to before it is let go. */
const drag = (page: Page, dx: number, dy: number) =>
  dialog(page).locator('.lightbox-stage').evaluate(async (el, [dx, dy]) => {
    const at = async (type: string, x: number, y: number) => {
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 7, pointerType: 'touch', clientX: 200 + x, clientY: 300 + y }))
      await new Promise((drawn) => requestAnimationFrame(() => setTimeout(drawn)))
    }
    await at('pointerdown', 0, 0)
    await at('pointermove', dx / 2, dy / 2)
    await at('pointermove', dx, dy)
    await at('pointerup', dx, dy)
  }, [dx, dy])

test.describe('an image of a study, seen large', () => {
  test('grows out of the small one onto the whole window, whole, and with its words', async ({ page }) => {
    await open(page, 2)
    await settled(page)
    const caption = await shot(page, 2).getAttribute('data-caption')
    await expect(dialog(page)).toContainText(caption!)
    await expect(dialog(page)).toContainText('3 / 8')
    const { picture, window: view, ratio } = await dialog(page).locator('.lightbox-picture').evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect()
      const image = el.querySelector('img')!
      return { picture: { x, y, width, height }, window: { width: innerWidth, height: innerHeight }, ratio: Number(image.getAttribute('width')) / Number(image.getAttribute('height')) }
    })
    expect(picture.x).toBeGreaterThanOrEqual(0)
    expect(picture.y).toBeGreaterThanOrEqual(0)
    expect(picture.x + picture.width).toBeLessThanOrEqual(view.width)
    expect(picture.y + picture.height).toBeLessThanOrEqual(view.height)
    expect(picture.width / picture.height).toBeCloseTo(ratio, 1)
    expect(picture.width).toBeGreaterThan(await shot(page, 2).locator('img').evaluate((el) => el.getBoundingClientRect().width))
    // One picture, not two.
    expect(await shot(page, 2).locator('img').evaluate((el) => getComputedStyle(el).opacity)).toBe('0')
  })

  test('starts exactly where the small one is', async ({ page }) => {
    await page.addInitScript(() => {
      const animate = Element.prototype.animate
      Element.prototype.animate = function (...args) {
        const one = animate.apply(this, args as Parameters<typeof animate>)
        if (this.classList.contains('lightbox-picture')) one.pause()
        return one
      }
    })
    await open(page, 5)
    const off = await page.evaluate(() => {
      const large = document.querySelector('.lightbox-picture')!.getBoundingClientRect()
      const small = document.querySelector('.shot[data-away] img')!.getBoundingClientRect()
      return Math.max(Math.abs(large.top - small.top), Math.abs(large.left + large.width / 2 - small.left - small.width / 2), Math.abs(large.height - small.height))
    })
    expect(off).toBeLessThan(3)
  })

  test.describe('on its way back', () => {
    type Landing = { jump: number; off: number }
    /** Holds the way in halfway if asked to, and measures the way out: how far the picture jumps as it sets off, and how far from the small one it lands. */
    const watch = (page: Page, holdWayIn: boolean) =>
      page.addInitScript((holdWayIn) => {
        const apart = (a: DOMRect, b: DOMRect) => Math.max(Math.abs(a.top - b.top), Math.abs(a.left + a.width / 2 - b.left - b.width / 2), Math.abs(a.height - b.height))
        const animate = Element.prototype.animate
        let was: DOMRect
        Element.prototype.animate = function (...args) {
          const one = animate.apply(this, args as Parameters<typeof animate>)
          if (!this.classList.contains('lightbox-picture')) return one
          one.pause()
          if ((args[1] as KeyframeAnimationOptions).fill !== 'forwards') {
            if (!holdWayIn) one.play()
            else one.currentTime = 60
            was = this.getBoundingClientRect()
            return one
          }
          const jump = holdWayIn ? apart(this.getBoundingClientRect(), was) : 0
          for (const other of this.getAnimations()) if (other !== one && other.playState === 'running') other.finish()
          one.currentTime = 219.9
          Object.assign(window, { landing: { jump, off: apart(this.getBoundingClientRect(), document.querySelector('.shot[data-away] img')!.getBoundingClientRect()) } })
          one.play()
          return one
        }
      }, holdWayIn)
    const landing = (page: Page) => page.evaluate(() => (window as unknown as { landing: Landing }).landing)

    test('lands on the small one after a finger dragged it down', async ({ page }) => {
      await watch(page, false)
      await open(page, 5)
      await settled(page)
      await drag(page, 5, 160)
      await expect(dialog(page)).toHaveCount(0)
      expect((await landing(page)).off).toBeLessThan(3)
    })

    test('turns around where it is when it is closed while it still opens', async ({ page }) => {
      await watch(page, true)
      await open(page, 5)
      await page.keyboard.press('Escape')
      await expect(dialog(page)).toHaveCount(0)
      const { jump, off } = await landing(page)
      expect(jump).toBeLessThan(3)
      expect(off).toBeLessThan(3)
    })
  })

  test('keeps the room of the scroll bar, so the page behind does not move sideways', async ({ page }) => {
    await open(page, 0)
    await expect(page.locator('html')).toHaveCSS('scrollbar-gutter', 'stable')
  })

  test('one finger looks around in it once two have made it larger', async ({ page, browserName, isMobile }) => {
    test.skip(browserName !== 'chromium' || !isMobile, 'Only Chromium lets a test pinch.')
    await open(page, 0)
    await settled(page)
    const stage = dialog(page).locator('.lightbox-stage')
    await expect(stage).toHaveCSS('touch-action', 'pinch-zoom')
    const cdp = await page.context().newCDPSession(page)
    const pinch = (scaleFactor: number) => cdp.send('Input.synthesizePinchGesture', { x: 200, y: 400, scaleFactor, gestureSourceType: 'touch' })
    await pinch(2)
    await expect(stage).toHaveCSS('touch-action', 'auto')
    const left = await page.evaluate(() => visualViewport!.offsetLeft)
    await cdp.send('Input.synthesizeScrollGesture', { x: 200, y: 400, xDistance: 80, yDistance: 0, gestureSourceType: 'touch' })
    expect(await page.evaluate(() => visualViewport!.offsetLeft)).toBeLessThan(left - 10)
    await expect(dialog(page)).toContainText('1 / 8')
  })

  test('goes through the set and gives the page back where it was', async ({ page }) => {
    const at = await open(page, 0)
    const [previous, next] = [en.study.shots.previous, en.study.shots.next].map((name) => dialog(page).getByRole('button', { name }))
    await expect(previous).toHaveAttribute('aria-disabled', 'true')
    await next.click()
    await expect(dialog(page)).toContainText('2 / 8')
    await page.keyboard.press('ArrowRight')
    await expect(dialog(page)).toContainText('3 / 8')
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await expect(shot(page, 2)).toBeFocused()
    await expect(shot(page, 2)).toBeInViewport()
    // Pressed while the gallery still slides into its place, which must not take the page along.
    expect(Math.abs((await page.evaluate(() => scrollY)) - at)).toBeLessThan(2)
    expect(await shot(page, 2).locator('img').evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
  })

  test('an image in the text opens with the ones it stands beside', async ({ page }) => {
    await page.goto('/id/project/tabe-lontara', { waitUntil: 'load' })
    const figure = page.locator('.prose-shots').first()
    await figure.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(page.locator('[data-strip][data-enhanced]').first()).toBeAttached()
    await figure.locator('a[data-shot]').nth(1).click()
    await expect(page.getByRole('dialog', { name: 'Gambar' })).toContainText('2 / 3')
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await expect(figure.locator('a[data-shot]').nth(1)).toBeFocused()
  })

  test('closes with its button and beside the picture, in Indonesian as well', async ({ page }) => {
    await open(page, 0, `/id${STUDY}`)
    const close = dialog(page).getByRole('button', { name: id.study.shots.close, exact: true })
    const box = (await close.boundingBox())!
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
    await close.click()
    await expect(dialog(page)).toHaveCount(0)
    await shot(page, 0).click()
    await settled(page)
    const stage = (await dialog(page).locator('.lightbox-stage').boundingBox())!
    const picture = (await dialog(page).locator('.lightbox-picture').boundingBox())!
    // An upright picture leaves room at its side, a wide one above it.
    const [side, above] = [picture.x - stage.x, picture.y - stage.y]
    expect(Math.max(side, above)).toBeGreaterThan(6)
    await page.mouse.click(...(side > above ? [stage.x + side / 2, stage.y + stage.height / 2] as const : [stage.x + stage.width / 2, stage.y + above / 2] as const))
    await expect(dialog(page)).toHaveCount(0)
  })

  test('a finger takes it to the next one, and down puts it away', async ({ page }) => {
    await open(page, 1)
    await settled(page)
    await drag(page, -20, 0)
    await expect(dialog(page)).toContainText('2 / 8')
    await drag(page, -120, 10)
    await expect(dialog(page)).toContainText('3 / 8')
    await drag(page, 120, 10)
    await expect(dialog(page)).toContainText('2 / 8')
    await drag(page, 5, 160)
    await expect(dialog(page)).toHaveCount(0)
  })

  test('has no serious accessibility violation while it is open', async ({ page }) => {
    await open(page, 0)
    await settled(page)
    const { violations } = await new AxeBuilder({ page }).include('dialog.lightbox').analyze()
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
  })

  test.describe('with less motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('is there at once and gone at once', async ({ page }) => {
      await open(page, 2)
      // Under the site's rule for less motion whatever still plays is over within the frame.
      const lasting = await dialog(page).evaluate((el) => el.getAnimations({ subtree: true }).map((one) => Number(one.effect?.getComputedTiming().duration)))
      expect(Math.max(0, ...lasting)).toBeLessThan(1)
      await page.keyboard.press('Escape')
      await expect(dialog(page)).toHaveCount(0)
    })
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })
    test('is a link to the file itself', async ({ page, request }) => {
      await page.goto(STUDY)
      const href = await shot(page, 0).getAttribute('href')
      const file = await request.get(href!)
      expect(file.status()).toBe(200)
      expect(file.headers()['content-type']).toMatch(/^image\//)
    })
  })
})
