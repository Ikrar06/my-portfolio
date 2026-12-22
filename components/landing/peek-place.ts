/** The little picture of a row, in pixels: its size, and the air between it and the row. */
export const PEEK = { w: 232, h: 208, gap: 8 } as const

type Band = { top: number; height: number }
type Place = {
  /** Where the list begins in the window. */
  list: { top: number }
  /** The row in the list. */
  row: Band
  /** The column of the sentences in the list, which is the picture's own. */
  column: { left: number; width: number }
  /** Where the pointer is across the list. */
  pointer: number
  /** What the site's header covers at the top of the window. */
  header: number
}

/**
 * Where the picture goes, in the list. It stands on the row, over the pointer,
 * so the row being read is never covered, and keeps to the column of the
 * sentences, so neither is a name. Under the row it only hangs where there is
 * no room over it: at the first rows of the list, and right under the header.
 */
export function placePeek({ list, row, column, pointer, header }: Place): { x: number; y: number; under: boolean } {
  const x = Math.max(column.left, Math.min(pointer - PEEK.w / 2, column.left + column.width - PEEK.w))
  const over = row.top - PEEK.gap - PEEK.h
  const under = over < 0 || list.top + over < header
  return { x, y: under ? row.top + row.height + PEEK.gap : over, under }
}

/** Whether the picture, at `y`, stands in front of a row. */
export const isBehind = (row: Band, y: number): boolean => row.top < y + PEEK.h && row.top + row.height > y
