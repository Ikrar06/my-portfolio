import { describe, expect, it } from 'vitest'
import { ATMOSPHERE, arrives, BEATS, CELLS, DARK, LOOP, partsAt, STILL, VEILS } from '@/components/scene/studies/dehazing-dcp-from-scratch/story'

const every = (step: number) => Array.from({ length: Math.round(LOOP / step) + 1 }, (_, index) => index * step)
const opacity = (t: number, name: string) => partsAt(t)[name]?.opacity ?? Number.NaN

describe('the dehazing scene', () => {
  it('names the same parts at every moment', () => {
    const names = Object.keys(partsAt(STILL)).sort()
    for (const t of [0, 1.2, 2.5, 3.3, 5, 7.1, 8.3, 9, 10.2, LOOP - 0.2]) expect(Object.keys(partsAt(t)).sort()).toEqual(names)
  })

  it('is the same every time it is asked', () => {
    for (const t of [0.4, 3.2, 6.1, STILL]) expect(partsAt(t)).toEqual(partsAt(t))
  })

  it('loops: the end of a round is its start', () => {
    expect(partsAt(LOOP)).toEqual(partsAt(0))
    expect(partsAt(LOOP + 2.5)).toEqual(partsAt(2.5))
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.01).stage.opacity).toBeLessThan(0.05)
  })

  it('keeps every opacity between 0 and 1 and writes no broken numbers', () => {
    for (const t of every(0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
      }
    }
  })

  it('lays a tile of the dark channel only once the patch has reached its place in the image', () => {
    for (let cell = 0; cell < CELLS; cell += 1) {
      expect(opacity(arrives(cell) - 0.02, `tile-${cell}`)).toBe(0)
      expect(opacity(arrives(cell) + 0.3, `tile-${cell}`)).toBe(1)
    }
  })

  it('finds the atmospheric light before it turns the dark channel into the transmission map', () => {
    expect(opacity(BEATS.found - 0.05, 'atmosphere')).toBe(0)
    expect(opacity(BEATS.found + 0.6, 'atmosphere')).toBe(1)
    expect(opacity(BEATS.found + 0.6, 'map-t')).toBe(0)
    expect(BEATS.invert).toBeGreaterThan(BEATS.found)
    expect(opacity(STILL, 'map-t')).toBe(1)
    // A is read where the dark channel is brightest.
    expect(DARK[ATMOSPHERE]).toBe(Math.max(...DARK))
  })

  it('lifts the haze only after the map has been refined, and the image is called J once it has', () => {
    const veiled = (t: number) => VEILS.reduce((sum, _, index) => sum + opacity(t, `veil-${index}`), 0)
    expect(veiled(BEATS.filter + 0.7)).toBeGreaterThan(veiled(STILL) * 5)
    expect(BEATS.lift).toBeGreaterThan(BEATS.filter)
    expect(opacity(BEATS.lift - 0.05, 'name-j')).toBe(0)
    expect(opacity(STILL, 'name-j')).toBe(1)
    expect(opacity(STILL, 'name-i')).toBe(0)
  })
})
