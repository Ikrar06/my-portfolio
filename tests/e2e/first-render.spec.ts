import { expect, test, type Page } from '@playwright/test'

/*
 * What a page opens on has to be readable even if no animation ever runs: a
 * renderer may never scroll, never paint a frame for a hidden tab, freeze its
 * clock, or stretch its window to the height of the whole page, as Google's
 * does when it takes the picture shown in Search Console. Every check here
 * loads a page and does not scroll.
 */

/** The parts of a page's first screen that have to be readable at once. */
const FIRST_SCREEN: Record<string, string[]> = {
  '/': ['.hero-title .rise', '#intro p:first-child > span', '.hero-sub', '.hero-body', '.hero-actions a'],
  '/id/project/sulo': ['main h1', '.study-words [data-fact="year"]', '.study-words h1 + p', '.study-words ul a'],
  '/project/agent-hub': ['main h1', '.study-words [data-fact="year"]', '.study-words h1 + p', '.study-words ul a'],
  '/design/nexus-2024': ['main h1', '.study-words [data-fact="year"]', '.study-words h1 + p'],
}

/** Two seconds, as the request asks: longer than any entrance, shorter than anyone waits. */
const SETTLE_MS = 2000

/**
 * Why each element matching the selector is not readable right now, or an
 * empty list. Readable means: it has a size, lies inside the window, nothing
 * on its way up the tree makes it transparent or hidden, and at a point across
 * its middle it is neither clipped away by a mask nor under anything opaque.
 * Playwright's own visibility counts transparent text as seen.
 */
async function unreadable(page: Page, selector: string): Promise<string[]> {
  return page.locator(selector).evaluateAll((elements, sel) => {
    if (elements.length === 0) return [`${sel}: nothing matches`]
    return elements.flatMap((el, i) => {
      const name = `${sel}[${i}]`
      const box = el.getBoundingClientRect()
      if (box.width < 1 || box.height < 1) return [`${name}: has no size`]
      if (box.top >= innerHeight || box.bottom <= 0) return [`${name}: outside the window (top ${Math.round(box.top)} of ${innerHeight})`]
      if (getComputedStyle(el).visibility !== 'visible') return [`${name}: visibility hidden`]
      for (let node: Element | null = el; node; node = node.parentElement) {
        const opacity = Number(getComputedStyle(node).opacity)
        if (opacity < 0.99) return [`${name}: transparent (opacity ${opacity} on ${node.tagName.toLowerCase()}.${node.className})`]
      }
      /*
       * Three points across its middle. Hit testing leaves out what a mask
       * clips away, so clipped text is not in the stack at any of them; what
       * lies above it there, such as a neighbour's track or hit area, has to
       * be see-through.
       */
      const y = Math.max(0, box.top) + Math.min(box.height / 2, 12)
      const clear = (over: Element) => {
        const style = getComputedStyle(over)
        return style.backgroundImage === 'none' && /rgba\(.*,\s*0\)|transparent/.test(style.backgroundColor)
      }
      const seenAt = (x: number) => {
        const stack = document.elementsFromPoint(x, y)
        const at = stack.findIndex((hit) => el === hit || el.contains(hit))
        return at !== -1 && stack.slice(0, at).every(clear)
      }
      if (![0.15, 0.5, 0.85].some((at) => seenAt(box.left + box.width * at))) {
        const top = document.elementFromPoint(box.left + box.width / 2, y)
        return [`${name}: covered or clipped (on top at its middle: ${top?.tagName.toLowerCase()}.${top?.className})`]
      }
      return []
    })
  }, selector)
}

async function expectFirstScreenReadable(page: Page, path: string): Promise<void> {
  const problems = (await Promise.all(FIRST_SCREEN[path].map((selector) => unreadable(page, selector)))).flat()
  expect(problems, `${path} after ${SETTLE_MS} ms without scrolling`).toEqual([])
}

/**
 * A tab opened in the background: it says it is hidden, paints no frame (so
 * no animation frame and no intersection report ever comes), and its CSS
 * animations stand still at their first frame.
 */
const HIDDEN_TAB = `(() => {
  Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: () => 'hidden' })
  Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get: () => true })
  window.requestAnimationFrame = () => 0
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }
  // The script runs before the page has an <html>; the freeze goes in as soon as it has one.
  const freeze = () => {
    const style = document.createElement('style')
    style.textContent = '*, *::before, *::after { animation-play-state: paused !important; }'
    document.documentElement.append(style)
  }
  if (document.documentElement) freeze()
  else {
    const wait = new MutationObserver(() => {
      if (!document.documentElement) return
      wait.disconnect()
      freeze()
    })
    wait.observe(document, { childList: true })
  }
  // And whatever had started by the time the page is parsed is wound back to its first frame.
  document.addEventListener('DOMContentLoaded', () => {
    for (const animation of document.getAnimations()) {
      animation.pause()
      // One tied to scrolling counts in percent, not milliseconds; its start is where the page already is.
      try { animation.currentTime = 0 } catch {}
    }
  })
})()`

for (const path of Object.keys(FIRST_SCREEN)) {
  test.describe(`the first screen of ${path}`, () => {
    test('is readable without scrolling', async ({ page }) => {
      await page.goto(path)
      await page.waitForTimeout(SETTLE_MS)
      await expectFirstScreenReadable(page, path)
    })

    test('is readable when the page opens in a hidden tab whose animations never run', async ({ page }) => {
      await page.addInitScript(HIDDEN_TAB)
      await page.goto(path)
      await page.waitForTimeout(SETTLE_MS)
      await expectFirstScreenReadable(page, path)
    })

    test('is readable in a window stretched to the height of the page, as Google renders it', async ({ page }) => {
      const { width } = page.viewportSize()!
      await page.setViewportSize({ width, height: 6000 })
      await page.goto(path)
      await page.waitForTimeout(SETTLE_MS)
      await expectFirstScreenReadable(page, path)
      // It stays at the top: the picture Google shows is not a page of empty ground.
      const top = await page.locator(FIRST_SCREEN[path][0]).first().evaluate((el) => el.getBoundingClientRect().top)
      expect(top).toBeLessThan(1280)
    })

    test('shows every section title when the whole page is in the window at once', async ({ page }, info) => {
      const { width } = page.viewportSize()!
      await page.goto(path)
      const height = await page.evaluate(() => document.documentElement.scrollHeight)
      await page.setViewportSize({ width, height: Math.min(height, 16_000) })
      await page.goto(path)
      await page.waitForTimeout(SETTLE_MS)
      await info.attach('whole page', { body: await page.screenshot(), contentType: 'image/png' })
      const fits = await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)
      const titles = fits ? 'main :is(h1, h2, .section-title)' : 'main h1'
      expect(await unreadable(page, titles)).toEqual([])
    })
  })
}

test.describe('below the first screen', () => {
  test('a block already in the window is let in even when no intersection report ever comes', async ({ page }) => {
    await page.addInitScript(HIDDEN_TAB)
    await page.goto('/id/project/sulo')
    await page.waitForTimeout(SETTLE_MS)
    const held = await page.evaluate(() =>
      [...document.querySelectorAll('[data-reveal]:not([data-reveal="print"])')]
        .filter((el) => el.getBoundingClientRect().top < innerHeight && Number(getComputedStyle(el).opacity) < 0.99)
        .map((el) => el.className || el.tagName),
    )
    expect(held).toEqual([])
  })
})
