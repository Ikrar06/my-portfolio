import { describe, expect, it } from 'vitest'
import { REVIEWS_COPY, STAMP_COPY, STATES, TABLE_STATES } from '@/components/scene/studies/restaurant-management-system-api/copy'
import * as story from '@/components/scene/studies/restaurant-management-system-api/story'

const { partsAt, LOOP, STILL } = story
const steps = (step: number) => Array.from({ length: Math.floor(LOOP / step) + 1 }, (_, index) => index * step)
const names = (t: number) => Object.keys(partsAt(t)).sort()
const lit = (t: number, state: number) => partsAt(t)[`lit-${state}`].opacity!
/** Where the ball is in the drawing's units, read back from what is written on it. */
const ballAt = (t: number) => {
  const [, x, y] = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(partsAt(t).ball.transform!)!
  return { x: Number(x), y: Number(y) }
}

describe('the restaurant API scene', () => {
  it('names the same parts at every moment', () => {
    const still = names(STILL)
    for (const t of [0, 1, 2.5, 4, 5.6, 7, 9, LOOP - 0.2]) expect(names(t)).toEqual(still)
  })

  it('is the same every time it is asked', () => {
    expect(partsAt(5.3)).toEqual(partsAt(5.3))
    expect(partsAt(STILL)).toEqual(partsAt(STILL))
  })

  it('loops: a round ends where the next begins, with nothing on the card either side', () => {
    expect(partsAt(LOOP)).toEqual(partsAt(0))
    expect(partsAt(0.001).stage.opacity).toBeLessThan(0.05)
    expect(partsAt(LOOP - 0.03).stage.opacity).toBeLessThan(0.05)
    expect(partsAt(STILL).stage.opacity).toBe(1)
  })

  it('writes only sane values over the whole round', () => {
    for (const t of steps(0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('takes the states one at a time and in order: none lights before the one above it is lit', () => {
    for (const t of steps(0.05)) {
      for (let state = 1; state < STATES.length; state += 1) if (lit(t, state) > 0) expect(lit(t, state - 1)).toBe(1)
    }
    expect(STATES.map((_, state) => lit(STILL, state))).toEqual([1, 1, 1, 1, 1])
    expect(lit(story.arrives(0) - 0.05, 0)).toBe(0)
  })

  it('rejects the skip: the ball never gets past the gate, READY stays dark, and the stamp comes only after the hit', () => {
    const { leaves, hits, back } = story.SKIP
    for (let t = leaves; t <= back; t += 0.02) {
      expect(ballAt(t).y).toBeLessThan(story.GATE.y - 10)
      expect(lit(t, 3)).toBe(0)
      expect(lit(t, 2)).toBe(0)
    }
    expect(partsAt(hits - 0.05).stamp.opacity).toBe(0)
    expect(partsAt(hits + 0.4).stamp.opacity).toBe(1)
    // Back where it was refused, in the state it is in.
    expect(ballAt(back + 0.1)).toEqual(story.NODES[1])
  })

  it('holds the table OCCUPIED from CONFIRMED until COMPLETED, and gives it back AVAILABLE', () => {
    const busy = (t: number) => partsAt(t)['table-busy'].opacity!
    const free = (t: number) => partsAt(t)['table-free'].opacity!
    expect(busy(story.arrives(1) - 0.05)).toBe(0)
    expect(busy(story.arrives(1) + 0.5)).toBe(1)
    expect(free(story.arrives(1) + 0.5)).toBe(0)
    expect(busy(story.arrives(4) - 0.05)).toBe(1)
    expect(busy(STILL)).toBe(0)
    expect(free(STILL)).toBe(1)
  })

  it('opens reviews only once the order is COMPLETED', () => {
    expect(partsAt(story.arrives(4) - 0.05)['lock-lit'].opacity).toBe(0)
    expect(partsAt(story.arrives(4) - 0.05).shackle.transform).toBe('translate(0px, 0px)')
    expect(partsAt(STILL)['lock-lit'].opacity).toBe(1)
    expect(partsAt(STILL).shackle.transform).toBe('translate(0px, -6px)')
  })

  it('turns the ticket into the order before it leaves the table', () => {
    const born = partsAt(story.BORN - 0.3)
    expect(born.ticket.opacity).toBe(1)
    expect(born.ball.opacity).toBe(0)
    expect(partsAt(story.LEAVES).ticket.opacity).toBe(0)
    expect(ballAt(story.LEAVES - 0.01)).toEqual(story.TABLE)
  })

  it('shows only words of the study', () => {
    expect(STATES).toEqual(['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'])
    expect(TABLE_STATES).toEqual({ free: 'AVAILABLE', busy: 'OCCUPIED' })
    expect(STAMP_COPY).toEqual({ en: 'rejected', id: 'ditolak' })
    expect(REVIEWS_COPY).toEqual({ en: 'reviews', id: 'ulasan' })
  })
})
