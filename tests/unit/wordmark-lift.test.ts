import { describe, expect, it } from 'vitest'
import { LIFT_REACH, liftFor, MAX_LIFT } from '@/lib/motion/wordmark'

describe('how far a letter of the footer wordmark rises under the pointer', () => {
  it('rises the full height when the pointer is over its centre', () => {
    expect(liftFor(0)).toBe(MAX_LIFT)
  })

  it('does not move once the pointer is out of reach', () => {
    expect(liftFor(LIFT_REACH)).toBe(0)
    expect(liftFor(LIFT_REACH * 3)).toBe(0)
  })

  it('treats a pointer on either side alike', () => {
    expect(liftFor(-0.4)).toBe(liftFor(0.4))
  })

  it('falls away smoothly: nearer letters always rise further', () => {
    const lifts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((d) => liftFor(d * LIFT_REACH))
    for (let i = 1; i < lifts.length; i += 1) expect(lifts[i]).toBeLessThan(lifts[i - 1])
  })

  it('has no step where it leaves off: the edge of its reach is reached at zero slope', () => {
    const justInside = liftFor(LIFT_REACH * 0.98)
    expect(justInside).toBeGreaterThan(0)
    expect(justInside).toBeLessThan(MAX_LIFT * 0.01)
  })
})
