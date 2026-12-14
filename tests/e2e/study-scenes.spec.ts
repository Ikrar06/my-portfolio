import fs from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const DIR = path.join(process.cwd(), 'content', 'en', 'projects')
const SLUGS = fs.readdirSync(DIR).map((file) => fs.readFileSync(path.join(DIR, file), 'utf8').match(/^slug:\s*"?([^"\n]+)"?/m)?.[1] ?? file.replace(/\.mdx$/, ''))

/** Every engineering study opens on a scene of its own; these hold for all of them. */
const poses = (page: Page) =>
  page.locator('[data-study-scene]').evaluate((scene) => [...scene.querySelectorAll('*')].map((el) => `${el.getAttribute('style')}${el.getAttribute('d')}${el.getAttribute('transform')}${el.getAttribute('opacity')}`).join('|'))

test.describe('the scene a study opens on', () => {
  for (const slug of SLUGS) {
    test(`${slug}: it plays in view, stays inside its card, and raises no error`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(`/project/${slug}`)
      const scene = page.locator('[data-study-scene]')
      await scene.scrollIntoViewIfNeeded()
      const before = await poses(page)
      await expect.poll(() => poses(page), { timeout: 8000 }).not.toBe(before)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
      expect(errors).toEqual([])
    })

    test(`${slug}: with less motion it stands still`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`/project/${slug}`)
      await page.locator('[data-study-scene]').scrollIntoViewIfNeeded()
      await page.waitForTimeout(500)
      const before = await poses(page)
      await page.waitForTimeout(1500)
      expect(await poses(page)).toBe(before)
    })
  }
})
