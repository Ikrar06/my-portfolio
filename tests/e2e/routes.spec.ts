import fs from 'node:fs'
import path from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'
import { loadProjectIndex } from '../../lib/content/paths'
import { nextControl } from './keys'

const CASE_STUDY = '/project/nyc-311-data-mining'
const section = (kind: 'projects' | 'design') => (kind === 'projects' ? 'project' : 'design')

/** Studies that have no Indonesian text yet, as paths under /id. Empty once everything is translated. */
const untranslated = (kind: 'projects' | 'design') => {
  const translated = new Set(fs.readdirSync(path.join(process.cwd(), 'content', 'id', kind)))
  return fs
    .readdirSync(path.join(process.cwd(), 'content', 'en', kind))
    .filter((file) => file.endsWith('.mdx') && !translated.has(file))
    .map((file) => {
      const source = fs.readFileSync(path.join(process.cwd(), 'content', 'en', kind, file), 'utf8')
      const slug = source.match(/^slug:\s*"?([^"\n]+)"?/m)?.[1] ?? file.replace(/\.mdx$/, '')
      return `/id/${kind === 'projects' ? 'project' : 'design'}/${slug}`
    })
}
const UNTRANSLATED = [...untranslated('projects'), ...untranslated('design')]

test.describe('case studies', () => {
  test('answers every case-study URL in both languages', async ({ request }) => {
    const index = await loadProjectIndex()
    expect(index).toHaveLength(22)
    for (const entry of index) {
      for (const prefix of ['', '/id']) {
        const url = `${prefix}/${section(entry.kind)}/${entry.slug}`
        const response = await request.get(url)
        expect(response.status(), url).toBe(200)
        expect(await response.text(), url).toMatch(/<h1[\s>]/)
      }
    }
  })

  test('shows the title as the page heading', async ({ page }) => {
    await page.goto(CASE_STUDY)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('NYC 311')
  })

  test('redirects file-name aliases to the canonical slug', async ({ request }) => {
    for (const prefix of ['', '/id']) {
      const response = await request.get(`${prefix}/project/nyc311`, { maxRedirects: 0 })
      expect(response.status()).toBe(308)
      expect(response.headers().location).toBe(`${prefix}${CASE_STUDY}`)
    }
  })

  test('marks untranslated case studies', async ({ page }) => {
    test.skip(UNTRANSLATED.length === 0, 'every study has an Indonesian text; the fallback is covered by unit tests')
    const response = await page.goto(UNTRANSLATED[0])
    expect(response?.status()).toBe(200)
    await expect(page.getByText(id.fallback.notice)).toBeVisible()
    await expect(page.getByText(id.fallback.notice)).toHaveAttribute('lang', 'id')
    await expect(page.locator('article')).toHaveAttribute('lang', 'en')
  })

  test('shows no translation notice on the English original', async ({ page }) => {
    await page.goto(CASE_STUDY)
    await expect(page.getByText(en.fallback.notice)).toHaveCount(0)
  })

  for (const url of ['/project/nope', '/id/project/nope', '/design/nyc-311-data-mining', '/nowhere/at/all']) {
    test(`answers ${url} with a 404 page in both languages`, async ({ page }) => {
      const response = await page.goto(url)
      expect(response?.status()).toBe(404)
      await expect(page.getByRole('heading', { name: en.notFound.title })).toBeVisible()
      await expect(page.getByText(id.notFound.title)).toBeVisible()
      await expect(page.getByRole('link', { name: en.notFound.home })).toHaveAttribute('href', '/')
      await expect(page.getByRole('link', { name: id.notFound.home })).toHaveAttribute('href', '/id')
    })
  }
})

test.describe('retired pages', () => {
  for (const [from, to] of [
    ['/about', '/#about'],
    ['/contact', '/#contact'],
    ['/shots', '/design'],
    ['/id/about', '/id#about'],
    ['/id/contact', '/id#contact'],
    ['/id/shots', '/id/design'],
  ]) {
    test(`redirects ${from} to ${to}`, async ({ page, baseURL }) => {
      await page.goto(from)
      expect(page.url()).toBe(`${baseURL}${to}`)
    })
  }

  test('redirects permanently', async ({ request }) => {
    const response = await request.get('/about', { maxRedirects: 0 })
    expect(response.status()).toBe(308)
  })

  test('keeps the query string', async ({ page, baseURL }) => {
    await page.goto('/about?ref=cv')
    expect(page.url()).toBe(`${baseURL}/?ref=cv#about`)
  })

  test('tolerates a trailing slash', async ({ page, baseURL }) => {
    await page.goto('/shots/')
    expect(page.url()).toBe(`${baseURL}/design`)
  })
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  for (const url of ['/', CASE_STUDY, '/id/project/nope', '/fr']) {
    test(`${url} is readable`, async ({ page }) => {
      await page.goto(url)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      // The hero's entrance is CSS and runs without JavaScript too; judge the
      // page once it is over (tests/e2e/hero-title.spec.ts checks how it ends).
      await page.waitForTimeout(1600)
      const state = await page.locator('body').evaluate((body) => ({
        background: getComputedStyle(body).backgroundColor,
        // Hidden on purpose, and shown without JavaScript: what holds the
        // space of the changing word (inside aria-hidden), the light that walks
        // over a drawn figure, and the rows of the work list, which CSS brings
        // in as they scroll into view, like every block marked data-reveal.
        hidden: [...body.querySelectorAll('main *:not([aria-hidden="true"]):not([aria-hidden="true"] *):not([data-part]):not(.work-row):not([data-reveal]):not(.prose > h1):not(.prose > h2)')].filter((el) => {
          const style = getComputedStyle(el)
          return style.opacity === '0' || style.visibility === 'hidden'
        }).length,
      }))
      expect(state).toEqual({ background: 'rgb(244, 241, 234)', hidden: 0 })
    })
  }
})

test.describe('keyboard and assistive technology', () => {
  test('lets a keyboard user skip the nav', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'no hardware keyboard on the phone profile')
    await page.goto('/')
    await page.keyboard.press(nextControl(page))
    await expect(page.getByRole('link', { name: en.nav.skip })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#content')).toBeFocused()
  })

  for (const url of ['/', '/id', '/project', '/id/project', '/design', CASE_STUDY, `/id${CASE_STUDY}`]) {
    test(`${url} has no serious accessibility violations`, async ({ page }) => {
      await page.goto(url)
      // Judge what a reader ends up with: let every block and label arrive first, as the audit scrolls the page itself.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
          window.scrollTo(0, y)
          await new Promise((done) => setTimeout(done, 60))
        }
      })
      await page.waitForTimeout(1500)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
    })
  }
})

// The renderer reads its fonts and the lockup from disk. On this machine they are always there; on the host only what the build packed is.
test('every preview image is packed with the fonts and the lockup it reads', () => {
  const root = path.join(process.cwd(), '.next/server/app')
  const routes = fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((file) => /(opengraph|twitter)-image\/route\.js\.nft\.json$/.test(file))
  expect(routes.length).toBeGreaterThan(0)
  for (const route of routes) {
    const { files } = JSON.parse(fs.readFileSync(path.join(root, route), 'utf8')) as { files: string[] }
    for (const name of ['Geist-Regular.ttf', 'Geist-SemiBold.ttf', 'GeistMono-Regular.ttf', 'lockup-horizontal-ink.svg', 'lockup-horizontal-on-orange.svg'])
      expect(files.some((file) => file.endsWith(`/${name}`)), `${route} has ${name}`).toBe(true)
  }
})

test.describe('the way home from an index', () => {
  for (const [path, home, back] of [
    ['/project', '/', en.study.back.home],
    ['/design', '/', en.study.back.home],
    ['/id/project', '/id', id.study.back.home],
    ['/id/design', '/id', id.study.back.home],
  ] as const) {
    test(`${path} opens with a link back to the landing page`, async ({ page }) => {
      await page.goto(path)
      const link = page.locator('main').getByRole('link', { name: back, exact: true })
      await expect(link).toBeVisible()
      // It comes before the title, so it is the first thing in the page after the header.
      expect(await link.evaluate((el) => !!(el.compareDocumentPosition(document.querySelector('h1')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true)
      await link.click()
      await expect(page).toHaveURL(new RegExp(`${home === '/' ? '' : home}/?$`))
      await expect(page.locator('h1')).toContainText(path.startsWith('/id') ? 'Membangun' : 'Building')
    })
  }
})
