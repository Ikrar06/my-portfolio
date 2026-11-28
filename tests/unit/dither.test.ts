import { describe, expect, it } from 'vitest'
import { BAYER_4, edgeBackground, orderedDither } from '@/lib/design/dither'

const fill = (value: number, n: number) => new Uint8Array(n).fill(value)
const ink = (bits: Uint8Array) => bits.reduce((sum, bit) => sum + bit, 0)

describe('orderedDither', () => {
  it('uses each threshold from 0 to 15 exactly once', () => {
    expect([...BAYER_4].sort((a, b) => a - b)).toEqual([...Array(16).keys()])
  })

  it('turns black into solid ink and white into bare paper', () => {
    expect(ink(orderedDither(fill(0, 64), 8, 8))).toBe(64)
    expect(ink(orderedDither(fill(255, 64), 8, 8))).toBe(0)
  })

  it('inks half the pixels of mid grey', () => {
    expect(ink(orderedDither(fill(128, 64), 8, 8))).toBe(32)
  })

  it('inks more as the image gets darker', () => {
    const density = [224, 160, 96, 32].map((v) => ink(orderedDither(fill(v, 256), 16, 16)))
    expect(density).toEqual([...density].sort((a, b) => a - b))
    expect(new Set(density).size).toBe(4)
  })

  it('returns only zeros and ones, one per pixel', () => {
    const bits = orderedDither(Uint8Array.from({ length: 48 }, (_, i) => i * 5), 8, 6)
    expect(bits).toHaveLength(48)
    expect([...new Set(bits)].sort()).toEqual([0, 1])
  })

  it('is deterministic and leaves its input alone', () => {
    const luma = Uint8Array.from({ length: 64 }, (_, i) => i * 4)
    const copy = Uint8Array.from(luma)
    expect(orderedDither(luma, 8, 8)).toEqual(orderedDither(luma, 8, 8))
    expect(luma).toEqual(copy)
  })

  it.each([
    [63, 8, 8],
    [64, 0, 8],
    [64, 8.5, 8],
    [64, -8, -8],
  ])('rejects %i bytes for %i by %i', (n, w, h) => {
    expect(() => orderedDither(fill(0, n), w, h)).toThrow(RangeError)
  })
})

describe('edgeBackground', () => {
  const W = 6
  const H = 6
  const grid = (rows: string[], map: Record<string, number>) =>
    Uint8Array.from(rows.join('').split('').map((c) => map[c]))
  const LUMA = { '.': 240, '#': 20, 'o': 240 }
  const flat = new Uint8Array(W * H) // no colour anywhere

  it('marks a plain light image as all background', () => {
    const bg = edgeBackground({ luma: fill(240, W * H), chroma: flat, width: W, height: H })
    expect(ink(bg)).toBe(W * H)
  })

  it('stops at the subject and keeps light areas enclosed by it', () => {
    const rows = ['......', '.####.', '.#oo#.', '.#oo#.', '.####.', '......']
    const bg = edgeBackground({ luma: grid(rows, LUMA), chroma: flat, width: W, height: H })
    const expected = rows.join('').split('').map((c) => (c === '.' ? 1 : 0))
    expect([...bg]).toEqual(expected)
  })

  it('does not treat light but colourful pixels as background', () => {
    const chroma = fill(90, W * H)
    const bg = edgeBackground({ luma: fill(240, W * H), chroma, width: W, height: H })
    expect(ink(bg)).toBe(0)
  })

  it('finds nothing when the edges are dark', () => {
    const bg = edgeBackground({ luma: fill(20, W * H), chroma: flat, width: W, height: H })
    expect(ink(bg)).toBe(0)
  })

  it('rejects planes of the wrong size', () => {
    expect(() => edgeBackground({ luma: fill(0, 35), chroma: flat, width: W, height: H })).toThrow(RangeError)
    expect(() => edgeBackground({ luma: fill(0, 36), chroma: fill(0, 35), width: W, height: H })).toThrow(RangeError)
  })
})
