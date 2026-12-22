import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

// Eight of its screens are in the gallery: wide and upright ones.
const STUDY = '/project/sulo'
const shot = (page: Page, index: number) => page.locator('[data-gallery="final"] a[data-shot]').nth(index)
const dialog = (page: Page) => page.locator('dialog.lightbox')

/** The gallery slides up into its place as it comes into view: nothing around the picture is moved any more. */
const arrived = (picture: Locator) =>
  expect.poll(() => picture.evaluate((el) => {
    const around = (one: Element | null): Element[] => (one ? [one, ...around(one.parentElement)] : [])
    return around(el).every((one) => getComputedStyle(one).transform === 'none')
  })).toBe(true)

const open = async (page: Page, index: number, path = STUDY) => {
  await page.goto(path, { waitUntil: 'load' })
  await shot(page, index).evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
  // The strip is in charge of its own buttons once the page is interactive, and so is the lightbox.
  await expect(page.locator('[data-gallery="final"] [data-strip][data-enhanced]')).toBeVisible()
  await arrived(shot(page, index))
  await shot(page, index).click()
  await expect(dialog(page)).toBeVisible()
}
const settled = (page: Page) => expect.poll(() => page.evaluate(() => document.getAnimations().filter((one) => ((one.effect as KeyframeEffect).target as Element | null)?.closest('.lightbox')).length)).toBe(0)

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

  test('goes through the set and gives the page back where it was', async ({ page }) => {
    await open(page, 0)
    const at = await page.evaluate(() => scrollY)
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
    expect(Math.abs((await page.evaluate(() => scrollY)) - at)).toBeLessThan(5)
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
    const drag = (dx: number, dy: number) =>
      dialog(page).locator('.lightbox-stage').evaluate((el, [dx, dy]) => {
        const at = (type: string, x: number, y: number) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 7, pointerType: 'touch', clientX: 200 + x, clientY: 300 + y }))
        at('pointerdown', 0, 0)
        at('pointermove', dx / 2, dy / 2)
        at('pointermove', dx, dy)
        at('pointerup', dx, dy)
      }, [dx, dy])
    await drag(-20, 0)
    await expect(dialog(page)).toContainText('2 / 8')
    await drag(-120, 10)
    await expect(dialog(page)).toContainText('3 / 8')
    await drag(120, 10)
    await expect(dialog(page)).toContainText('2 / 8')
    await drag(5, 160)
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
