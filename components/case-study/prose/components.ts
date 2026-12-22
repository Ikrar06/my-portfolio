import { createElement, type ComponentProps, type ReactNode } from 'react'
import type { Locale } from '@/i18n/routing'
import { FencedBlock } from '@/components/case-study/flow/fenced-block'
import { ProseShots } from './prose-shots'
import { ProseTable } from './prose-table'
import { PROSE_SHOTS, type Placed } from './remark-shots'
import { PROSE_TABLE } from './remark-tables'

export { proseShots } from './remark-shots'
export { remarkProseTables } from './remark-tables'

/**
 * What the long text of a study is drawn with, in the language of the text:
 * a fenced block that is a flow becomes a diagram, a table its own box, and a
 * paragraph of images a figure (remark-tables.ts and remark-shots.ts route the
 * last two here). `placed` is what is known of those images.
 */
export function proseComponents(locale: Locale, placed: Placed) {
  return {
    pre: (props: ComponentProps<'pre'>) => createElement(FencedBlock, { ...props, locale }),
    [PROSE_SHOTS]: ({ sources }: { sources: string }) => createElement(ProseShots, { sources, placed, locale }),
    [PROSE_TABLE]: (props: { children?: ReactNode }) => createElement(ProseTable, { ...props, locale }),
  }
}
