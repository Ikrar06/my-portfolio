import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'

test.describe('feedback', () => {
  test('an action changes colour at once', async ({ page }) => {
    await page.goto('/')
    const duration = await page.getByRole('link', { name: en.hero.viewWork }).evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))
    expect(duration).toBe(0)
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
