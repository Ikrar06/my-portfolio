import { plot } from '@/components/sheet/plot'
import type { Fact } from '@/data/profile'

type TitleBlockProps = {
  facts: readonly Fact[]
  /** Accessible name for the list. */
  label: string
  /** The beat on which the first cell arrives when the page opens; each later cell takes the next. */
  plotFrom: number
}

/**
 * The title block of the sheet: the facts a reader looks for first, each in
 * its own ruled cell, as on an engineering drawing.
 */
export function TitleBlock({ facts, label, plotFrom }: TitleBlockProps) {
  return (
    <dl aria-label={label} className="title-block grid border-t border-line">
      {facts.map((fact, index) => (
        <div key={fact.id} data-fact={fact.id} className="border-line px-4 py-4 md:px-5" {...plot(plotFrom + index)}>
          <dt className="font-mono text-label uppercase text-subtle">{fact.label}</dt>
          <dd className="mt-1.5 text-[0.9375rem] leading-snug text-fg text-pretty">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}
