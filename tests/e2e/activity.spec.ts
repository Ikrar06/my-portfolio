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

  test('pointing at a day frames it and names its date and count; leaving puts the busiest day back', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'touch screens have no hover')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const drawing = page.locator('#about [data-activity] svg[data-layout="full"]')
    await drawing.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const readout = drawing.locator('[data-readout]')
    const rest = await readout.getAttribute('data-rest')
    expect(rest).toMatch(/\d/)
    await expect(readout).toHaveText(rest ?? '')
    const day = drawing.locator('[data-day]').nth(100)
    await day.hover()
    await expect(readout).toHaveText((await day.getAttribute('data-label')) ?? '')
    const cursor = drawing.locator('[data-cursor]')
    await expect(cursor).toHaveAttribute('visibility', 'visible')
    expect(Number(await cursor.getAttribute('x'))).toBe(Number(await day.getAttribute('x')) - 2)
    await page.mouse.move(2, 2)
    await expect(readout).toHaveText(rest ?? '')
    await expect(cursor).toHaveAttribute('visibility', 'hidden')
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
