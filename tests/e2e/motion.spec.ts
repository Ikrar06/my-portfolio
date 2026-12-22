import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'

test.describe('feedback', () => {
  test('an action takes its colour in a short step and gives a little under the press', async ({ page }) => {
    await page.goto('/')
    const action = page.getByRole('link', { name: en.hero.viewWork })
    const step = () => action.evaluate((el) => ({ duration: parseFloat(getComputedStyle(el).transitionDuration), property: getComputedStyle(el).transitionProperty }))
    // As the theme is set on a fresh page, nothing is allowed to ease for a moment.
    await expect.poll(async () => (await step()).duration).toBeGreaterThan(0)
    const { duration, property } = await step()
    expect(duration).toBeLessThanOrEqual(0.2)
    expect(property).not.toContain('all')
    const scale = () => action.evaluate((el) => getComputedStyle(el).scale)
    expect(await scale()).toBe('none')
    const { x, y, width, height } = (await action.boundingBox())!
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await expect.poll(scale).toBe('0.97')
    // Let go somewhere else, so the page is not left.
    await page.mouse.move(2, 2)
    await page.mouse.up()
    await expect.poll(scale).toMatch(/^(none|1)$/)
  })

  test('in the index of projects the arrow of a row steps forward under the pointer and the link itself stays put', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'touch screens have no hover')
    await page.goto('/project')
    const link = page.locator('main a.work-row').first()
    // Bring it to the middle of the screen and let its block finish arriving.
    await link.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(1200)
    const arrow = link.locator('svg')
    const shift = () => arrow.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)
    const before = await link.boundingBox()
    expect(await shift()).toBe(0)
    expect(await arrow.evaluate((el) => getComputedStyle(el).transitionTimingFunction)).toMatch(/^cubic-bezier\(/)
    await link.hover()
    await expect.poll(shift, { timeout: 2000 }).toBeGreaterThan(2)
    expect(await link.boundingBox()).toEqual(before)
  })

})
