import { describe, expect, it } from 'vitest'
import { BAYER_4, inkedCells } from '@/lib/design/bayer'

const key = (cell: { column: number; row: number }) => `${cell.column},${cell.row}`

describe('Bayer matrix', () => {
  it('uses each threshold from 0 to 15 exactly once', () => {
    expect([...BAYER_4].sort((a, b) => a - b)).toEqual([...Array(16).keys()])
  })

  it('inks n cells at a density of n sixteenths', () => {
    for (const density of [0, 1, 4, 8, 12, 16]) expect(inkedCells(density)).toHaveLength(density)
  })

  it('keeps every cell inside the four by four grid', () => {
    for (const cell of inkedCells(16)) {
      expect(cell.column).toBeGreaterThanOrEqual(0)
      expect(cell.column).toBeLessThan(4)
      expect(cell.row).toBeGreaterThanOrEqual(0)
      expect(cell.row).toBeLessThan(4)
    }
    expect(new Set(inkedCells(16).map(key)).size).toBe(16)
  })

  it('only ever adds ink as the density rises', () => {
    const lighter = new Set(inkedCells(5).map(key))
    const darker = new Set(inkedCells(9).map(key))
    for (const cell of lighter) expect(darker.has(cell)).toBe(true)
  })

  it('spreads half ink as a checkerboard, never two inked neighbours in a row', () => {
    const half = new Set(inkedCells(8).map(key))
    for (const cell of inkedCells(8)) expect(half.has(key({ column: cell.column + 1, row: cell.row }))).toBe(false)
  })

  it.each([-1, 17, 2.5, Number.NaN])('rejects a density of %s', (density) => {
    expect(() => inkedCells(density)).toThrow(RangeError)
  })
})
