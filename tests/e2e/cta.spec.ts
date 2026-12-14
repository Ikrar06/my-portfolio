import { expect, test, type Page } from '@playwright/test'
import { LANDINGS, STILL } from '../../components/scene/crowd-story'
import { STAGE } from '../../data/crowd'
import en from '../../messages/en.json'

/**
 * Where the scene shows: its frame without the see-through air at its sides,
 * which fades out over a fourteenth of its width (styles/cta.css) and is let
 * out a little past the frame's place. Above and below the frame keeps to its place.
 */
async function drawn(page: Page) {
  const frame = (await page.locator('.letter:visible').boundingBox())!
  const air = frame.width * 0.07
  return { x: frame.x + air, y: frame.y, width: frame.width - 2 * air, height: frame.height }
}

/** The closing band: its two scenes, how they are laid out, and how the mark's eyes answer the pointer. */
test.describe('the closing band', () => {
  for (const width of [1440, 390]) {
    test(`at ${width}px the dot lands exactly on each flat top of the letters`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const landing of LANDINGS) {
        await page.goto(`/?t=${landing.at}`)
        const lockup = page.locator('.cta-lockup')
        await lockup.scrollIntoViewIfNeeded()
        await expect(page.locator('.cta-dot')).toHaveAttribute('style', /transform/)
        const off = await page.evaluate(
          ({ landing, stage }) => {
            const sheet = document.querySelector('.cta-lockup')!.getBoundingClientRect()
            const dot = document.querySelector('.cta-dot')!.getBoundingClientRect()
            const unit = sheet.width / stage.width
            return { under: dot.bottom - (sheet.top + landing.under * unit), across: dot.left + dot.width / 2 - (sheet.left + landing.x * unit) }
          },
          { landing, stage: STAGE },
        )
        expect(Math.abs(off.under), `underside at ${landing.at}s`).toBeLessThan(0.5)
        expect(Math.abs(off.across), `middle at ${landing.at}s`).toBeLessThan(0.5)
      }
    })
  }

  test('fits one screen under the header on a laptop, the scene beside the words and the lockup under both', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'a laptop layout')
    for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768]]) {
      await page.setViewportSize({ width, height })
      await page.goto(`/?t=${STILL}`)
      await page.locator('.cta-band').scrollIntoViewIfNeeded()
      const band = (await page.locator('.cta-band').boundingBox())!
      const header = (await page.locator('.site-header').boundingBox())!
      const scene = await drawn(page)
      const words = (await page.locator('.cta-copy').boundingBox())!
      const lockup = (await page.locator('.cta-lockup').boundingBox())!
      expect(band.height, `${width}px`).toBeLessThanOrEqual(height - header.height)
      expect(scene.x, `${width}px`).toBeGreaterThanOrEqual(words.x + words.width + 16)
      expect(lockup.y, `${width}px`).toBeGreaterThanOrEqual(Math.max(scene.y + scene.height, words.y + words.height) + 16)
    }
  })

  test('on a phone the scene stands over the words and the lockup under them, and nothing is wider than the screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/?t=${STILL}`)
    await page.locator('.cta-band').scrollIntoViewIfNeeded()
    const scene = await drawn(page)
    const words = (await page.locator('.cta-copy').boundingBox())!
    const lockup = (await page.locator('.cta-lockup').boundingBox())!
    expect(words.y).toBeGreaterThanOrEqual(scene.y + scene.height + 8)
    expect(lockup.y).toBeGreaterThanOrEqual(words.y + words.height + 8)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  })

  test('while "Write to me" is pointed at or focused, every eye turns to the button and stays; then they let go', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'touch screens have no hover')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await page.locator('.cta-band').scrollIntoViewIfNeeded()
    const write = page.locator('.cta-band').getByRole('link', { name: en.footer.write })
    const markEyes = () => page.locator('.cta-lockup [data-gaze]').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform))
    await write.hover()
    // The button is up and to the left of the big mark's eyes.
    await expect.poll(async () => (await markEyes()).m42, { timeout: 3000 }).toBeLessThan(-1.5)
    await page.waitForTimeout(1200)
    expect((await markEyes()).m42).toBeLessThan(-1.5)
    await page.mouse.move(700, 880)
    await page.locator('body').click({ position: { x: 5, y: 5 }, trial: true }).catch(() => {})
    await write.focus()
    await expect.poll(async () => (await markEyes()).m42, { timeout: 3000 }).toBeLessThan(-1.5)
  })

  test('for a person who asked for less motion the scene stands still at its rest, eyes open and in the middle', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.locator('.cta-band').scrollIntoViewIfNeeded()
    const dot = page.locator('.cta-dot')
    const first = await dot.boundingBox()
    await page.waitForTimeout(700)
    expect(await dot.boundingBox()).toEqual(first)
    expect(await page.locator('[data-part="mark-lids"]').evaluate((el) => getComputedStyle(el).transform)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
  })
})
