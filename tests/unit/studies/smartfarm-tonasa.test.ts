import { describe, expect, it } from 'vitest'
import { CROSSING, FLOOR, READINGS } from '@/components/scene/studies/smartfarm-tonasa/layout'
import { arrived, landed, LOOP, partsAt, STILL } from '@/components/scene/studies/smartfarm-tonasa/story'

const steps = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step)
const scaleY = (transform: string | undefined) => Number(/scale\([\d.-]+, ([\d.-]+)\)/.exec(transform ?? '')?.[1] ?? NaN)

describe('the story of Smartfarm Tonasa', () => {
  it('names the same parts at every moment', () => {
    const names = Object.keys(partsAt(STILL)).sort()
    for (const t of steps(0, LOOP, 0.37)) expect(Object.keys(partsAt(t)).sort()).toEqual(names)
  })

  it('is the same every time it is asked, and starts over after a round', () => {
    expect(partsAt(5.2)).toEqual(partsAt(5.2))
    expect(partsAt(LOOP)).toEqual(partsAt(0))
    expect(partsAt(3.1 + LOOP)).toEqual(partsAt(3.1))
    // Faded out at the end of a round and in at the start of the next, so the seam is never seen.
    expect(partsAt(LOOP - 0.03).stage.opacity).toBeLessThan(0.05)
    expect(partsAt(0).stage.opacity).toBe(0)
  })

  it('keeps every opacity and every line it draws between nothing and whole', () => {
    for (const t of steps(0, LOOP, 0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('learns the healthy range only once the first readings have landed', () => {
    expect(scaleY(partsAt(landed(3) - 0.05).band.transform)).toBe(0)
    expect(partsAt(landed(3) - 0.05)['name-band'].opacity).toBe(0)
    expect(scaleY(partsAt(landed(6)).band.transform)).toBe(1)
    expect(partsAt(STILL)['name-band'].opacity).toBe(1)
  })

  it('forecasts the refill after the last reading, at the floor of the range', () => {
    expect(CROSSING.y).toBe(FLOOR)
    expect(CROSSING.x).toBeGreaterThan(READINGS[READINGS.length - 1].x)
    expect(partsAt(landed(6)).forecast.dash).toBe(1)
    expect(partsAt(landed(6)).refill.opacity).toBe(0)
    expect(partsAt(STILL).forecast.dash).toBe(0)
    expect(partsAt(STILL).refill.opacity).toBe(1)
  })

  it('shows the recommendation on the phone only after it arrives, and the manager decides after that', () => {
    const before = partsAt(arrived - 0.05)
    expect([before.note.opacity, before['phone-lit'].opacity, before.press.opacity]).toEqual([0, 0, 0])
    const after = partsAt(arrived + 0.6)
    expect(after.note.opacity).toBe(1)
    expect(after.press.opacity).toBe(0)
    expect(partsAt(STILL).press.opacity).toBe(1)
  })

  it('weakens the solution as readings come in, and it is full again once the manager has said yes', () => {
    const strength = (t: number) => partsAt(t).nutrient.opacity!
    expect(strength(landed(6) + 0.5)).toBeLessThan(strength(landed(0) - 0.1) - 0.4)
    expect(strength(STILL)).toBe(1)
    expect(scaleY(partsAt(STILL).level.transform)).toBe(1)
  })
})
