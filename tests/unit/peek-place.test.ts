import { describe, expect, it } from 'vitest'
import { isBehind, PEEK, placePeek } from '@/components/landing/peek-place'

const list = { top: 100 }
const row = { top: 400, height: 80 }
const column = { left: 500, width: 480 }
const place = (over: Partial<Parameters<typeof placePeek>[0]> = {}) => placePeek({ list, row, column, pointer: 740, header: 56, ...over })

describe('where the little picture of a row stands', () => {
  it('stands on the row, over the pointer, and never covers the row itself', () => {
    const { x, y, under } = place()
    expect(x).toBe(740 - PEEK.w / 2)
    expect(y + PEEK.h + PEEK.gap).toBe(row.top)
    expect(under).toBe(false)
  })

  it('stays in the column of the sentences, so no name, chip or year is covered', () => {
    expect(place({ pointer: 4 }).x).toBe(column.left)
    expect(place({ pointer: 2000 }).x).toBe(column.left + column.width - PEEK.w)
    expect(place({ column: { left: 500, width: 100 } }).x).toBe(500)
  })

  it('hangs under the first rows, where it would leave the list', () => {
    const { y, under } = place({ row: { top: 80, height: 80 } })
    expect(y).toBe(160 + PEEK.gap)
    expect(under).toBe(true)
  })

  it('hangs under the row when the header leaves no room over it', () => {
    expect(place({ list: { top: -200 } }).under).toBe(true)
  })

  it('knows which rows it stands in front of', () => {
    const y = 192
    const behind = [0, 80, 160, 240, 320, 400].map((top) => isBehind({ top, height: 80 }, y))
    expect(behind).toEqual([false, false, true, true, true, false])
  })
})
