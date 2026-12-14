import { describe, expect, it } from 'vitest'
import { CONVERSION } from '@/components/scene/studies/ecommerce-trust-simulation/copy'
import { SHOWN_SLOTS } from '@/components/scene/studies/ecommerce-trust-simulation/layout'
import { BEATS, LOOP, partsAt, STILL } from '@/components/scene/studies/ecommerce-trust-simulation/story'

const steps = (to: number, step: number) => Array.from({ length: Math.floor(to / step) + 1 }, (_, index) => Math.round(index * step * 1000) / 1000)
const yOf = (transform: string | undefined) => Number(/translate\([-\d.]+px, ([-\d.]+)px\)/.exec(transform ?? '')![1])

describe('the story of the e-commerce trust simulation', () => {
  it('names the same parts at every moment', () => {
    const names = Object.keys(partsAt(STILL)).sort()
    for (const t of [0, 1.7, 4.2, 6.5, 8.3, 10, LOOP - 0.1]) expect(Object.keys(partsAt(t)).sort()).toEqual(names)
  })

  it('is the same every time it is asked', () => {
    expect(partsAt(5.123)).toEqual(partsAt(5.123))
    expect(partsAt(STILL)).toEqual(partsAt(STILL))
  })

  it('starts over where it ended', () => {
    expect(partsAt(LOOP)).toEqual(partsAt(0))
    expect(partsAt(LOOP + 6.5)).toEqual(partsAt(6.5))
    // The round ends faded out, as it begins.
    expect(partsAt(LOOP - 0.01).stage.opacity).toBe(0)
    expect(partsAt(0).stage.opacity).toBe(0)
  })

  it('keeps every opacity and every line within bounds over the whole round', () => {
    for (const t of steps(LOOP, 0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('lets the first shopper read only honest reviews, and leave without buying', () => {
    const reading = partsAt(BEATS.shopperA.read + 0.5)
    expect(reading['fake-0'].opacity).toBe(0)
    expect(reading['genuine-0'].opacity).toBe(1)
    const after = partsAt(BEATS.shopperA.leave + 0.6)
    expect(after['shopper-a'].opacity).toBe(0)
    expect(after['cart-lit'].opacity).toBe(0)
    expect(after['count-text'].text).toBe('0%')
  })

  it('buries the honest reviews under the burst before the second shopper reads', () => {
    const reading = partsAt(BEATS.shopperB.read)
    for (const index of [0, 1, 2]) expect(reading[`genuine-${index}`].opacity).toBe(0)
    const fakesSeen = Object.entries(reading).filter(([name, part]) => name.startsWith('fake-') && part.opacity === 1)
    expect(fakesSeen).toHaveLength(SHOWN_SLOTS)
  })

  it('lights the cart and counts the conversion only once the second shopper lands in it', () => {
    const before = partsAt(BEATS.shopperB.lands - 0.05)
    expect(before['cart-lit'].opacity).toBe(0)
    expect(before['count-text'].text).toBe('0%')
    const still = partsAt(STILL)
    expect(still['cart-lit'].opacity).toBe(1)
    expect(still['count-text'].text).toBe(`${CONVERSION}%`)
    expect(yOf(still['shopper-b'].transform)).toBeGreaterThan(yOf(partsAt(BEATS.shopperB.read)['shopper-b'].transform))
  })

  it('lights the stars of the rating only as the fake reviews arrive', () => {
    expect(partsAt(BEATS.burst - 0.05)['star-4'].opacity).toBe(0)
    expect(partsAt(STILL)['star-4'].opacity).toBe(1)
    expect(partsAt(BEATS.burst - 0.05)['star-0'].opacity).toBe(1)
  })
})
