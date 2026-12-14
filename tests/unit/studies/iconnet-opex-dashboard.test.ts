import { describe, expect, it } from 'vitest'
import { BARS, ROUTE, ROWS } from '@/components/scene/studies/iconnet-opex-dashboard/layout'
import { arrives, CONFIRM, filled, LOOP, partsAt, reviewed, STILL } from '@/components/scene/studies/iconnet-opex-dashboard/story'

const steps = (to: number, step: number) => Array.from({ length: Math.round(to / step) + 1 }, (_, index) => Math.round(index * step * 1000) / 1000)
const names = (t: number) => Object.keys(partsAt(t)).sort()

describe('the story of the ICONNET finance dashboard', () => {
  it('names the same parts at every moment', () => {
    const still = names(STILL)
    for (const t of [0, 0.4, 1.7, 3.6, CONFIRM + 0.2, 6, LOOP - 0.1]) expect(names(t)).toEqual(still)
  })

  it('is the same every time it is asked, and starts over where it ended', () => {
    expect(partsAt(5.55)).toEqual(partsAt(5.55))
    expect(partsAt(0)).toEqual(partsAt(LOOP))
    expect(partsAt(2.3 + LOOP)).toEqual(partsAt(2.3))
    // The round fades in and out on an empty card, so the loop point shows nothing.
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.01).stage.opacity).toBeLessThan(0.05)
  })

  it('writes only opacities from 0 to 1, dashes from -1 to 1, and no broken numbers', () => {
    for (const t of steps(LOOP, 0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        // A trail is drawn in from its head (1 to 0) and taken away from its tail (0 to -1).
        if (part.dash !== undefined) expect(part.dash >= -1 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('enriches each row only once it has landed in the batch', () => {
    ROWS.forEach((_, row) => {
      expect(partsAt(arrives(row) - 0.05)[`tag-${row}`].opacity).toBe(0)
      expect(partsAt(arrives(row) + 0.9)[`tag-${row}`].opacity).toBe(1)
    })
  })

  it('keeps the batch pending, and every chart empty, until the review has passed every row', () => {
    const before = partsAt(CONFIRM - 0.05)
    expect(before.pending.opacity).toBe(1)
    expect(before.confirmed.opacity).toBe(0)
    expect(filled(CONFIRM - 0.05).every((level) => level === 0)).toBe(true)
    ROWS.forEach((_, row) => expect(reviewed(row)).toBeLessThan(CONFIRM))
    const after = partsAt(STILL)
    expect(after.pending.opacity).toBe(0)
    expect(after.confirmed.opacity).toBe(1)
    expect(after.check.opacity).toBe(1)
  })

  it('reconciles every row into the budget line it belongs to, and fills every line', () => {
    expect(new Set(ROUTE).size).toBe(BARS.length)
    const levels = filled(STILL)
    levels.forEach((level, bar) => {
      expect(level).toBeCloseTo(BARS[bar].realised)
      expect(level).toBeLessThan(1)
    })
    // A line rises only once a row has reached it: the second line gets two, one after the other.
    const twice = ROUTE.map((bar, row) => ({ bar, row })).filter(({ bar }) => bar === ROUTE[0])
    expect(twice.length).toBeGreaterThan(1)
  })
})
