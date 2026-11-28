import { describe, expect, it } from 'vitest'
import { createRateLimiter } from '@/lib/contact/rate-limit'

function setup(limit = 5, windowMs = 600_000) {
  const clock = { now: 1_000_000 }
  const limiter = createRateLimiter({ limit, windowMs, now: () => clock.now })
  return { clock, limiter }
}

describe('createRateLimiter', () => {
  it('allows up to the limit inside the window, then refuses', () => {
    const { limiter } = setup()
    for (let i = 0; i < 5; i += 1) expect(limiter.check('1.2.3.4').allowed).toBe(true)
    const sixth = limiter.check('1.2.3.4')
    expect(sixth.allowed).toBe(false)
    expect(sixth.retryAfterSeconds).toBe(600)
  })

  it('says how long to wait, counted from the oldest message in the window', () => {
    const { clock, limiter } = setup(2, 60_000)
    limiter.check('k')
    clock.now += 20_000
    limiter.check('k')
    clock.now += 10_000
    expect(limiter.check('k')).toEqual({ allowed: false, retryAfterSeconds: 30 })
  })

  it('allows again once the window has passed', () => {
    const { clock, limiter } = setup(1, 60_000)
    expect(limiter.check('k').allowed).toBe(true)
    expect(limiter.check('k').allowed).toBe(false)
    clock.now += 60_001
    expect(limiter.check('k').allowed).toBe(true)
  })

  it('counts each address on its own', () => {
    const { limiter } = setup(1)
    expect(limiter.check('a').allowed).toBe(true)
    expect(limiter.check('b').allowed).toBe(true)
    expect(limiter.check('a').allowed).toBe(false)
  })

  it('does not count a refused attempt against the sender', () => {
    const { clock, limiter } = setup(1, 60_000)
    limiter.check('k')
    for (let i = 0; i < 10; i += 1) limiter.check('k')
    clock.now += 60_001
    expect(limiter.check('k').allowed).toBe(true)
  })

  it('forgets addresses whose window has passed, so memory does not grow without bound', () => {
    const { clock, limiter } = setup(1, 60_000)
    for (let i = 0; i < 100; i += 1) limiter.check(`address-${i}`)
    expect(limiter.size()).toBe(100)
    clock.now += 60_001
    limiter.check('fresh')
    expect(limiter.size()).toBe(1)
  })

  it.each([[0, 1000], [1, 0], [1.5, 1000]])('rejects a limit of %s and a window of %s', (limit, windowMs) => {
    expect(() => createRateLimiter({ limit, windowMs })).toThrow(RangeError)
  })
})
