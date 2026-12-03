import fs from 'node:fs'
import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'

/** The figure exists only when the build could ask GitHub; the build reads the same file. */
const hasToken = fs.existsSync('.env.local') && /^GITHUB_TOKEN=\S+/m.test(fs.readFileSync('.env.local', 'utf8'))

test.describe('the year of work on GitHub', () => {
  test.skip(!hasToken, 'no GitHub token in this environment: the figure is left out by design')

  for (const width of [360, 1440] as const) {
    test(`at ${width}px the calendar shows a full year, whole inside its sheet, with no label cut off`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      const figure = page.locator('#about [data-activity] figure')
      await figure.scrollIntoViewIfNeeded()
      await expect(figure.getByText('FIG. 05')).toBeVisible()
      await expect(figure.getByText(en.about.activity.caption)).toBeVisible()
      const drawing = figure.locator('svg:visible')
      await expect(drawing).toHaveCount(1)
      const shape = await drawing.evaluate((svg) => {
        const frame = svg.getBoundingClientRect()
        const inside = (el: Element) => {
          const box = el.getBoundingClientRect()
          return box.left >= frame.left - 0.5 && box.right <= frame.right + 0.5 && box.top >= frame.top - 0.5 && box.bottom <= frame.bottom + 0.5
        }
        return {
          days: svg.querySelectorAll('[data-day]').length,
          busiest: svg.querySelectorAll('[data-busiest]').length,
          cut: [...svg.querySelectorAll('text, [data-day]')].filter((el) => !inside(el)).map((el) => el.textContent || el.getAttribute('data-day')),
          scale: frame.width / Number(svg.getAttribute('width')),
        }
      })
      expect(shape.days).toBeGreaterThanOrEqual(364)
      expect(shape.days).toBeLessThanOrEqual(371)
      expect(shape.busiest).toBe(1)
      expect(shape.cut).toEqual([])
      // Drawn at one unit per pixel, so the dots stay sharp.
      expect(shape.scale).toBeCloseTo(1, 2)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  }

  test('the numbers beside it are the ones GitHub gave, and the link goes to the profile', async ({ page }) => {
    await page.goto('/')
    const facts = page.getByRole('list', { name: en.about.activity.factsLabel })
    await facts.scrollIntoViewIfNeeded()
    await expect(facts.getByRole('listitem')).toHaveCount(3)
    for (const item of await facts.getByRole('listitem').all()) expect(await item.textContent()).toMatch(/\d/)
    await expect(page.locator('#about').getByRole('link', { name: en.about.activity.profile })).toHaveAttribute('href', /^https:\/\/github\.com\//)
  })

  test('under the pointer each week rises by how much was done that week, the busiest week highest, and settles again', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const figure = page.locator('#about [data-activity] figure')
    await figure.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.mouse.move(2, 2)
    const rises = () =>
      figure.locator('svg[data-layout="wide"] [data-week]').evaluateAll((weeks) =>
        weeks.map((week) => ({
          share: Number(getComputedStyle(week).getPropertyValue('--w')),
          rise: -new DOMMatrixReadOnly(getComputedStyle(week).transform).m42,
        })),
      )
    await expect.poll(async () => Math.max(...(await rises()).map((week) => week.rise)), { timeout: 5000 }).toBeCloseTo(0, 1)
    await figure.hover()
    await expect.poll(async () => Math.max(...(await rises()).map((week) => week.rise)), { timeout: 3000 }).toBeCloseTo(6, 1)
    const open = await rises()
    const busiest = open.reduce((most, week) => (week.share > most.share ? week : most))
    expect(busiest.share).toBe(1)
    for (const week of open) expect(week.rise).toBeCloseTo(week.share * 6, 1)
    await page.mouse.move(2, 2)
    await expect.poll(async () => Math.max(...(await rises()).map((week) => week.rise)), { timeout: 3000 }).toBeCloseTo(0, 1)
  })
})

test.describe('the downloads of Sulo', () => {
  test.skip(!hasToken, 'no GitHub token in this environment: the block is left out by design')

  for (const width of [360, 1440] as const) {
    test(`at ${width}px the study shows the counts GitHub gave, inside the page`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/project/sulo')
      const block = page.getByRole('group', { name: en.study.downloads.label })
      await block.scrollIntoViewIfNeeded()
      await expect(block).toBeVisible()
      const values = await block.locator('dd').allInnerTexts()
      expect(values.length).toBeGreaterThanOrEqual(2)
      for (const value of values) expect(value).toMatch(/^[\d,.]+$/)
      // The first figure is the sum of the others.
      const [total, ...parts] = values.map((value) => Number(value.replace(/[,.]/g, '')))
      expect(parts.reduce((sum, part) => sum + part, 0)).toBe(total)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  }
})
