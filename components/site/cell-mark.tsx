'use client'

import { Sel } from '@/components/brand/sel'
import { cellContent, CELLS, type CellId } from '@/lib/motion/cells'
import { useCells } from '@/lib/motion/use-cells'

/** CSS pixels. Sel is not drawn smaller than 24. */
const SIZE = { rail: 24, title: 28 } as const

/**
 * The marker of one section: empty brackets before it is reached, a star while
 * it makes its entrance, Sel while it is read, and its number after. It is
 * decoration; the link or the heading beside it carries the name.
 */
export function CellMark({ cell, place }: { cell: CellId; place: keyof typeof SIZE }) {
  const cells = useCells()
  const index = CELLS.indexOf(cell)

  return <Sel content={cellContent(cells, index)} size={SIZE[place]} tone={index === cells.active ? undefined : 'muted'} idleBlink />
}
