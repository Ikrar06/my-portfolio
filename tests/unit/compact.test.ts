import { describe, expect, it } from 'vitest'
import { AT_TOP, followScroll, TURN } from '@/lib/motion/compact'

const read = (...positions: number[]) => positions.reduce(followScroll, { y: 0, compact: false })

describe('the header while the page scrolls', () => {
  it('draws in on the way down and opens again on the way up', () => {
    expect(read(400).compact).toBe(true)
    expect(read(400, 800, 700).compact).toBe(false)
  })

  it('is always open at the top of the page', () => {
    expect(read(AT_TOP).compact).toBe(false)
    expect(read(900, 0).compact).toBe(false)
  })

  it('ignores a tremble, but adds up a slow scroll', () => {
    expect(read(400, 400 - TURN + 1).compact).toBe(true)
    const slow = Array.from({ length: TURN + 1 }, (_, step) => 400 - step - 1)
    expect(read(400, ...slow).compact).toBe(false)
  })
})
