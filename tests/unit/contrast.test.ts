import { describe, expect, it } from 'vitest'
import { contrastRatio } from '@/lib/design/contrast'

describe('contrastRatio', () => {
  it('is 21 for black on white', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1)
  })

  it('is 1 for identical colours', () => {
    expect(contrastRatio('#2B59FF', '#2B59FF')).toBeCloseTo(1, 5)
  })

  it('does not depend on argument order', () => {
    expect(contrastRatio('#0A0A0A', '#EDEDEA')).toBe(contrastRatio('#EDEDEA', '#0A0A0A'))
  })

  it('accepts lower-case hex', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1)
  })

  it('rejects malformed input', () => {
    for (const bad of ['', 'red', '#FFF', '#GGGGGG']) {
      expect(() => contrastRatio(bad, '#000000')).toThrow(RangeError)
    }
  })
})
