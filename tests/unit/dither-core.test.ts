import { describe, expect, it } from 'vitest'
import { BAYER_8, bayer, inkAt, rampCells } from '@/lib/dither/core'

describe('the 8x8 ordered dither', () => {
  it('holds each of the 64 thresholds exactly once', () => {
    expect([...BAYER_8].sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i))
  })

  it('gives a threshold between 0 and 1 for any cell, repeating every 8 cells either way', () => {
    for (const [x, y] of [[0, 0], [3, 5], [7, 7], [-1, -1], [100, 13]]) {
      const t = bayer(x, y)
      expect(t).toBeGreaterThan(0)
      expect(t).toBeLessThan(1)
      expect(bayer(x + 8, y)).toBe(t)
      expect(bayer(x, y - 8)).toBe(t)
    }
  })

  it('inks a share of an 8x8 block equal to the tone asked for', () => {
    for (const tone of [0, 0.25, 0.5, 0.75, 1]) {
      let inked = 0
      for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) if (inkAt(x, y, tone)) inked += 1
      expect(inked).toBe(Math.round(tone * 64))
    }
  })

  it('never inks for a tone of nothing and always inks for full tone, whatever the cell', () => {
    for (let i = 0; i < 64; i += 1) {
      expect(inkAt(i % 8, i >> 3, 0)).toBe(false)
      expect(inkAt(i % 8, i >> 3, 1)).toBe(true)
    }
  })
})

describe('a ramp of ink, dense at one end and sparse at the other', () => {
  it('lists the cells of a column-repeating tile whose tone falls from the top to the foot', () => {
    const cells = rampCells({ columns: 8, rows: 32, from: 1, to: 0 })
    const perRow = Array.from({ length: 32 }, (_, row) => cells.filter((cell) => cell.row === row).length)
    expect(perRow[0]).toBe(8)
    expect(perRow[31]).toBe(0)
    // Four-row bands never gain ink on the way down.
    const bands = Array.from({ length: 8 }, (_, band) => perRow.slice(band * 4, band * 4 + 4).reduce((a, b) => a + b, 0))
    for (let i = 1; i < bands.length; i += 1) expect(bands[i]).toBeLessThanOrEqual(bands[i - 1])
  })

  it('keeps every cell inside the tile', () => {
    for (const cell of rampCells({ columns: 8, rows: 10, from: 0.9, to: 0.1 })) {
      expect(cell.column).toBeGreaterThanOrEqual(0)
      expect(cell.column).toBeLessThan(8)
      expect(cell.row).toBeGreaterThanOrEqual(0)
      expect(cell.row).toBeLessThan(10)
    }
  })
})
