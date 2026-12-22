import { expect, test, type Page } from '@playwright/test'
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

test.describe('from a card to its page', () => {
  /** The parts of the page the browser moves by itself in the change to `path`. */
  const moved = async (page: Page, click: () => Promise<void>, path: RegExp) => {
    await page.evaluate(() => {
      const start = document.startViewTransition?.bind(document)
      if (!start) return
      const store = window as unknown as { moved: string[] }
      store.moved = []
      document.startViewTransition = ((...args: Parameters<typeof start>) => {
        const transition = start(...args)
        const read = () => {
          store.moved = document.getAnimations().flatMap((one) => {
            const { pseudoElement } = one.effect as KeyframeEffect
            const lasts = Number(one.effect?.getComputedTiming().duration)
            return pseudoElement?.startsWith('::view-transition-group(') ? [`${pseudoElement.slice(24, -1)} ${lasts}`] : []
          })
        }
        transition.ready.then(read, () => {})
        return transition
      }) as typeof document.startViewTransition
    })
    await click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    return page.evaluate(() => (window as unknown as { moved?: string[] }).moved ?? [])
  }
  const open = async (page: Page) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    const card = page.locator('.work-card', { has: page.getByRole('heading', { name: 'Sulo' }) })
    await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    return () => card.locator('.work-card-link').click()
  }

  test('the card and the scene on it go along to the head of the study', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'on a phone the scene stands under the first window of the study')
    const names = await moved(page, await open(page), /\/project\/sulo$/)
    expect(names).toEqual(expect.arrayContaining(['card-sulo 400', 'scene-sulo 400']))
    // It ends as the plain page: nothing keeps a name, and the study can be used.
    await expect(page.getByRole('button', { name: `${en.scene.pause}: Sulo` })).toBeVisible()
  })

  test('a page without a counterpart simply changes', async ({ page }) => {
    await page.goto('/project', { waitUntil: 'networkidle' })
    const names = await moved(page, () => page.locator('.work-list a[href$="/project/smartfarm-tonasa"]').click(), /smartfarm-tonasa$/)
    expect(names.filter((name) => /^(card|scene)-/.test(name))).toEqual([])
  })

  test.describe('with less motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('takes no time', async ({ page }) => {
      const names = await moved(page, await open(page), /\/project\/sulo$/)
      for (const name of names) expect(name).toMatch(/ 0$/)
    })
  })
})
