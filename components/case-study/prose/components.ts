import { createElement, type ComponentProps, type ReactNode } from 'react'
import type { Locale } from '@/i18n/routing'
import { FencedBlock } from '@/components/case-study/flow/fenced-block'
import { ProseTable } from './prose-table'
import { PROSE_TABLE } from './remark-tables'

export { remarkProseTables } from './remark-tables'

/**
 * What the long text of a study is drawn with, in the language of the text:
 * a fenced block that is a flow becomes a diagram, and a table its own box
 * (remark-tables.ts routes the tables here).
 */
export function proseComponents(locale: Locale) {
  return {
    pre: (props: ComponentProps<'pre'>) => createElement(FencedBlock, { ...props, locale }),
    [PROSE_TABLE]: (props: { children?: ReactNode }) => createElement(ProseTable, { ...props, locale }),
  }
}
