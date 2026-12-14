import { describe, expect, it } from 'vitest'
import { alignedY, PIN, SHEETS } from '@/components/scene/studies/iconnet-sales-dashboard/layout'
import { BEATS, LOOP, partsAt, reach, STILL, strip } from '@/components/scene/studies/iconnet-sales-dashboard/story'

const steps = (to: number, step: number) => Array.from({ length: Math.round(to / step) + 1 }, (_, index) => index * step)
const translateOf = (transform = '') => {
  const found = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(transform)
  return found ? { x: Number(found[1]), y: Number(found[2]) } : null
}

describe('the ICONNET sales scene', () => {
  it('names the same parts at every moment', () => {
    const names = Object.keys(partsAt(STILL)).sort()
    for (const t of steps(LOOP, 0.37)) expect(Object.keys(partsAt(t)).sort()).toEqual(names)
  })

  it('is the same at the same moment', () => {
    for (const t of [0, 1.2, 3.3, STILL, LOOP - 0.1]) expect(partsAt(t)).toEqual(partsAt(t))
  })

  it('starts each round where the last one ended: out of sight', () => {
    expect(partsAt(0)).toEqual(partsAt(LOOP))
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.01).stage.opacity).toBeLessThan(0.05)
  })

  it('keeps opacities and drawn lines between 0 and 1 over the whole round', () => {
    for (const t of steps(LOOP, 0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity).toBeGreaterThanOrEqual(0)
        if (part.opacity !== undefined) expect(part.opacity).toBeLessThanOrEqual(1)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('lights a file’s row for the customer only once the ball has reached it, and has the file straightened by then', () => {
    SHEETS.forEach((_, sheet) => {
      expect(partsAt(reach(sheet) - 0.05)[`match-${sheet}`].opacity).toBe(0)
      expect(partsAt(reach(sheet) + 0.3)[`match-${sheet}`].opacity).toBeGreaterThan(0.9)
      expect(translateOf(partsAt(reach(sheet))[`sheet-${sheet}`].transform)?.y).toBeCloseTo(alignedY(sheet), 0)
    })
  })

  it('fills each part of the customer row only when that file’s row has come down, all before the ball leaves for the map', () => {
    SHEETS.forEach((_, sheet) => {
      expect(partsAt(strip(sheet).lands - 0.05)[`segment-${sheet}`].opacity).toBe(0)
      expect(partsAt(strip(sheet).lands + 0.3)[`segment-${sheet}`].opacity).toBe(1)
      expect(strip(sheet).lands).toBeLessThan(BEATS.toMap)
    })
  })

  it('draws the map only after the ball has landed on it, and leaves the ball there in the still', () => {
    expect(partsAt(BEATS.landed - 0.05)['island-lit'].transform).toContain('scale(0, 0)')
    expect(partsAt(STILL)['island-lit'].transform).toContain('scale(1, 1)')
    expect(partsAt(STILL)['island-lit'].transform).toContain(`translate(${PIN.x}px, ${PIN.y}px)`)
    const ball = translateOf(partsAt(STILL).ball.transform)
    expect(ball?.x).toBeCloseTo(PIN.x, 0)
    expect(Math.abs((ball?.y ?? 0) - PIN.y)).toBeLessThan(3)
  })
})
