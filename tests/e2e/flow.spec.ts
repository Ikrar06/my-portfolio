import { expect, test, type Page } from '@playwright/test'

/** Every study with a flow in its text, and how many stops it has. */
const FLOWS = [
  ['/project/sinora', 8],
  ['/id/project/tabe-lontara', 8],
  ['/project/cirebon-kuring-cafe', 9],
  ['/id/project/iconnet-opex-dashboard', 7],
  ['/project/restaurant-management-system-api', 5],
] as const

const WIDTHS = [360, 768, 1280, 1440] as const

/** Brings the flow into view and holds its ride still, so that a test can set the time. */
async function holdRide(page: Page) {
  await page.locator('.flow').evaluate((flow) => flow.scrollIntoView({ block: 'center' }))
  await expect(page.locator('.flow')).toHaveAttribute('data-seen', '')
  await page.locator('.flow').evaluate((flow) => {
    for (const ride of flow.getAnimations({ subtree: true })) ride.pause()
  })
}

/** What can be seen of the ride at each of these moments. */
const seenAt = (page: Page, times: readonly number[]) =>
  page.locator('.flow').evaluate((flow, moments) => {
    const rides = flow.getAnimations({ subtree: true })
    const middle = (el: Element) => {
      const box = el.getBoundingClientRect()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    const shown = (ball: Element) => {
      for (let el: Element | null = ball; el && el !== flow; el = el.parentElement) {
        const style = getComputedStyle(el)
        if (style.opacity === '0' || style.display === 'none') return false
      }
      return true
    }
    return moments.map((ms) => {
      for (const ride of rides) ride.currentTime = ms
      const balls = [...flow.querySelectorAll('.flow-ball')].filter(shown)
      const wire = balls[0]?.closest('.flow-wire')
      const ink = wire?.querySelector('.flow-ink')?.getBoundingClientRect()
      const at = balls[0] ? middle(balls[0]) : null
      const down = wire ? wire.getBoundingClientRect().height > wire.getBoundingClientRect().width : false
      const off = ink && at ? Math.abs(down ? ink.bottom - at.y : ink.right - at.x) : 0
      return { ms, balls: balls.length, off: Math.round(off) }
    })
  }, times)

for (const width of WIDTHS) {
  test(`at ${width}px every flow stands in its panel: stops in columns, words clear of each other, the ball at the last stop`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    for (const [path, count] of FLOWS) {
      await page.goto(path)
      const flow = await page.locator('.flow').evaluate((el) => {
        const panel = el.querySelector('.flow-track')!.getBoundingClientRect()
        const boxes = (selector: string) => [...el.querySelectorAll(selector)].map((part) => part.getBoundingClientRect())
        const words = boxes('.flow-label')
        const stations = boxes('.flow-station')
        const ball = el.querySelector('.flow-ball[data-parked]')!.getBoundingClientRect()
        const meet = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
        const last = stations.at(-1)!
        return {
          stops: el.querySelectorAll('.flow-stop').length,
          outside: words.filter((box) => box.left < panel.left || box.right > panel.right || box.bottom > panel.bottom).length,
          meeting: words.filter((box, index) => words.some((other, at) => at !== index && meet(box, other))).length,
          covered: words.filter((box) => meet(box, ball) || stations.some((station) => meet(box, station))).length,
          columns: new Set(stations.map((box) => Math.round(box.left))).size,
          ball: Math.round(Math.hypot(ball.x + ball.width / 2 - (last.x + last.width / 2), ball.y + ball.height / 2 - (last.y + last.height / 2))),
          moving: el.getAnimations({ subtree: true }).length,
        }
      })
      expect(flow, `${path} at ${width}`).toMatchObject({ stops: count, outside: 0, meeting: 0, covered: 0, ball: 0, moving: 0 })
      expect(flow.columns, `${path} at ${width}`).toBe(width === 360 ? 1 : flow.columns)
      expect(flow.columns).toBeLessThanOrEqual(5)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    }
    await context.close()
  })
}

for (const width of [390, 1440] as const) {
  test(`at ${width}px one ball rides the track, never two and never none, and the ink ends under it`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/project/sinora', '/project/restaurant-management-system-api']) {
      await page.goto(path)
      await holdRide(page)
      const seen = await seenAt(page, Array.from({ length: 125 }, (_, index) => index * 37))
      expect(seen.filter((moment) => moment.balls !== 1), path).toEqual([])
      expect(seen.filter((moment) => moment.off > 1), path).toEqual([])
    }
  })
}

test('the words of a flow can be read before the ball sets out, and it waits until the flow is well inside the window', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/project/sinora')
  const flow = page.locator('.flow')
  await flow.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.85, behavior: 'instant' }))
  await page.waitForTimeout(400)
  await expect(flow).not.toHaveAttribute('data-seen', /.*/)
  const opacity = await flow.locator('.flow-label').evaluateAll((labels) => labels.map((label) => getComputedStyle(label).opacity))
  expect(new Set(opacity)).toEqual(new Set(['1']))
  await flow.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(flow).toHaveAttribute('data-seen', '')
})
