import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import id from '../../messages/id.json'
import { nextControl } from './keys'

const EMAIL = 'ikrargempurtrn@gmail.com'
const VALID = { name: 'Ada Lovelace', message: 'Hello, I would like to talk about a role.' }

/**
 * The form sends nothing itself: it opens the visitor's mail app with the
 * message written. A field is only usable once the page has woken up, so a
 * test waits for that before it types or focuses.
 */
async function fill(page: Page, labels: typeof en.contact.form) {
  const form = page.locator('#contact form')
  await expect(form.getByLabel(labels.name)).toBeEnabled()
  await form.getByLabel(labels.name).fill(VALID.name)
  await form.getByLabel(labels.message).fill(VALID.message)
  return form
}

/** No request may leave the page for a message: there is no endpoint any more. */
function posts(page: Page) {
  const seen: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST') seen.push(request.url())
  })
  return seen
}

test.describe('contact', () => {
  for (const [path, messages] of [['/', en], ['/id', id]] as const) {
    test(`${path} hands a written message to the mail app and says so`, async ({ page }) => {
      const sent = posts(page)
      await page.goto(`${path}#contact`)
      const form = await fill(page, messages.contact.form)
      await form.getByRole('button', { name: messages.contact.form.send }).click()
      await expect(form.getByRole('status')).toHaveText(messages.contact.form.sent)
      expect(sent).toEqual([])
      // The message stays, in case the mail app did not open.
      await expect(form.getByLabel(messages.contact.form.message)).toHaveValue(VALID.message)
    })

    test(`${path} names the section and shows the address`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 2, name: messages.contact.title, exact: true })).toBeVisible()
      await expect(page.locator('#contact').getByRole('link', { name: EMAIL })).toHaveAttribute('href', `mailto:${EMAIL}`)
    })
  }

  test('an empty form explains each field, sends nothing and puts the cursor in the first', async ({ page }) => {
    const sent = posts(page)
    await page.goto('/#contact')
    const form = page.locator('#contact form')
    await form.getByRole('button', { name: en.contact.form.send }).click()
    for (const error of Object.values(en.contact.form.errors)) await expect(form.getByText(error)).toBeVisible()
    await expect(form.getByLabel(en.contact.form.name)).toBeFocused()
    expect(sent).toEqual([])
  })

  test('the status region is rendered before anything is sent, so screen readers announce what arrives in it', async ({ page }) => {
    await page.goto('/#contact')
    const status = page.locator('#contact form [role=status]')
    await expect(status).toHaveCount(1)
    expect(await status.evaluate((el) => getComputedStyle(el).display)).not.toBe('none')
    await expect(status).toBeEmpty()
  })

  test('pressing Enter in an empty field raises its error as an alert, though focus does not move', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'no hardware keyboard')
    await page.goto('/#contact')
    const form = page.locator('#contact form')
    await expect(form.getByLabel(en.contact.form.name)).toBeEnabled()
    await form.getByLabel(en.contact.form.name).focus()
    await page.keyboard.press('Enter')
    await expect(form.getByRole('alert').filter({ hasText: en.contact.form.errors.name })).toBeVisible()
    await expect(form.getByLabel(en.contact.form.name)).toBeFocused()
  })

  test('the form can be completed with the keyboard alone', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('mobile'), 'no hardware keyboard')
    await page.goto('/#contact')
    await expect(page.locator('#contact form').getByLabel(en.contact.form.name)).toBeEnabled()
    await page.locator('#contact form').getByLabel(en.contact.form.name).focus()
    await page.keyboard.type(VALID.name)
    await page.keyboard.press(nextControl(page))
    await page.keyboard.type(VALID.message)
    await page.keyboard.press(nextControl(page))
    await expect(page.getByRole('button', { name: en.contact.form.send })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#contact form').getByRole('status')).toHaveText(en.contact.form.sent)
  })

  test('the Contact link in the nav lands on the section', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('navigation', { name: en.nav.label }).getByRole('link', { name: en.nav.contact }).click()
    await expect(page).toHaveURL(/#contact$/)
    await expect(page.locator('#contact')).toBeInViewport()
  })

  for (const scheme of ['dark', 'light'] as const) {
    test.describe(`in the ${scheme} theme`, () => {
      test.use({ colorScheme: scheme })

      test('the section with its errors showing has no serious accessibility violation', async ({ page }) => {
        await page.goto('/#contact')
        const form = page.locator('#contact form')
        await form.getByRole('button', { name: en.contact.form.send }).click()
        await expect(form.getByText(en.contact.form.errors.name)).toBeVisible()
        const { violations } = await new AxeBuilder({ page }).include('#contact').analyze()
        expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
      })
    })
  }

  test('the last section keeps clear of the closing band', async ({ page }) => {
    await page.goto('/')
    // Measured where a reader sees it: at the end of the page, with the form settled in place.
    await page.locator('#contact button[type=submit]').scrollIntoViewIfNeeded()
    await page.waitForTimeout(200)
    const gap = await page.evaluate(() => {
      const button = document.querySelector('#contact button[type=submit]') as HTMLElement
      const footer = document.querySelector('.cta-band') as HTMLElement
      return footer.getBoundingClientRect().top - button.getBoundingClientRect().bottom
    })
    expect(gap).toBeGreaterThanOrEqual(64)
  })

  test('fits a small phone, errors included', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/id#contact')
    await page.locator('#contact form').getByRole('button', { name: id.contact.form.send }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  })
})
