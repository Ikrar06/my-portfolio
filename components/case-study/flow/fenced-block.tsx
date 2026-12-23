import { isValidElement, type ComponentProps, type ReactNode } from 'react'
import type { Locale } from '@/i18n/routing'
import { FlowDiagram } from './flow-diagram'
import { layoutTrack } from './layout'
import { parseFlow } from './parse-flow'

/**
 * A fenced block of a study. One with no language that reads as a flow
 * (parse-flow.ts) is drawn as a diagram; anything else is the code it is, in
 * an ordinary `pre > code`.
 */

type FencedBlockProps = ComponentProps<'pre'> & { locale: Locale }

/** The text of a block with no language: the plain string inside its one `code`. */
export function bareText(children: ReactNode): string | null {
  if (!isValidElement<{ className?: string; children?: ReactNode }>(children)) return null
  const { className, children: text } = children.props
  return className === undefined && typeof text === 'string' ? text : null
}

export function FencedBlock({ locale, ...props }: FencedBlockProps) {
  const text = bareText(props.children)
  const flow = text === null ? null : parseFlow(text)
  const track = flow ? layoutTrack(flow) : null
  return track ? <FlowDiagram track={track} locale={locale} /> : <pre {...props} />
}
