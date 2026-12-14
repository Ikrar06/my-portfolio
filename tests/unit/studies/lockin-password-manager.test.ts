import { describe, expect, it } from 'vitest'
import { COPY } from '@/components/scene/studies/lockin-password-manager/copy'
import { BORDER } from '@/components/scene/studies/lockin-password-manager/layout'
import { BEATS, LOOP, partsAt, STILL } from '@/components/scene/studies/lockin-password-manager/story'

const steps = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step)
const LOOP_TIMES = steps(0, LOOP, 0.1)
/** Where a part has been moved to in the drawing, from the first translate of its transform. */
const placeOf = (transform: string | undefined) => {
  const [, x, y] = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(transform ?? '') ?? []
  return { x: Number(x), y: Number(y) }
}

describe('the story of LockIn', () => {
  it('names the same parts at every moment', () => {
    const names = Object.keys(partsAt(STILL)).sort()
    for (const t of [0, 1.3, 3, 4.5, 6.3, 7, 9.6, LOOP - 0.1]) expect(Object.keys(partsAt(t)).sort()).toEqual(names)
  })

  it('is the same every time it is asked, and starts over after a round', () => {
    expect(partsAt(4.2)).toEqual(partsAt(4.2))
    expect(partsAt(0)).toEqual(partsAt(LOOP))
    expect(partsAt(3.3 + LOOP)).toEqual(partsAt(3.3))
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.02).stage.opacity).toBeLessThan(0.05)
  })

  it('never writes an opacity or a line outside 0 to 1, nor a number that is not one', () => {
    for (const t of LOOP_TIMES) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('stretches the password for 100,000+ rounds before any key exists', () => {
    expect(partsAt(BEATS.keys.born - 0.05)['key-enc'].opacity).toBe(0)
    expect(partsAt(BEATS.keys.born - 0.05)['key-ver'].opacity).toBe(0)
    expect(partsAt(BEATS.spin.from + 0.4)['count-text'].text).not.toContain('+')
    expect(partsAt(BEATS.keys.born)['count-text'].text).toBe('100000+')
    expect(partsAt(STILL, COPY.en.count)['count-text'].text).toBe('100,000+')
    expect(partsAt(STILL, COPY.id.count)['count-text'].text).toBe('100.000+')
  })

  it('lights the lock only once the encryption key is in it, and seals the secret only after it has reached the lock', () => {
    expect(partsAt(BEATS.keys.arrive - 0.05)['lock-lit'].opacity).toBe(0)
    expect(partsAt(BEATS.keys.arrive + 0.4)['lock-lit'].opacity).toBe(1)
    expect(partsAt(BEATS.keys.arrive - 0.05)['gate-lit'].opacity).toBe(0)
    for (const t of steps(0, BEATS.ball.arrive, 0.05)) expect(partsAt(t).blob.opacity).toBe(0)
    expect(partsAt(BEATS.ball.arrive + 0.3).ball.opacity).toBe(0)
    expect(partsAt(STILL).blob.opacity).toBe(1)
  })

  it('keeps the readable secret above the line at every moment, and only the sealed blob ends below it', () => {
    for (const t of LOOP_TIMES) {
      const parts = partsAt(t)
      if (parts.ball.opacity! > 0) expect(placeOf(parts.ball.transform).y).toBeLessThan(BORDER.y)
    }
    expect(placeOf(partsAt(STILL).blob.transform).y).toBeGreaterThan(BORDER.y)
  })

  it('clears every key and the typed password from memory at logout, and the server keeps the blob', () => {
    const after = partsAt(BEATS.logout + 1)
    expect([after['key-enc'].opacity, after['key-ver'].opacity, after['dot-0'].opacity, after['drum-lit'].opacity]).toEqual([0, 0, 0, 0])
    expect([after.blob.opacity, after.logout.opacity]).toEqual([1, 1])
    const still = partsAt(STILL)
    expect([still['key-enc'].opacity, still['key-ver'].opacity, still['dot-7'].opacity, still.logout.opacity]).toEqual([1, 1, 1, 0])
  })
})
