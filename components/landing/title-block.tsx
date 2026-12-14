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
 * The strip under the hero: the facts a reader looks for first, each in its
 * own cell.
 */
export function TitleBlock({ facts, label, plotFrom }: TitleBlockProps) {
  return (
    <dl aria-label={label} className="title-block page-column grid gap-x-10 gap-y-8 py-10 md:py-14">
      {facts.map((fact, index) => (
        <div key={fact.id} data-fact={fact.id} className="min-w-0" {...plot(plotFrom + index)}>
          <dt className="font-mono text-label uppercase text-subtle">{fact.label}</dt>
          <dd className="mt-1.5 text-small leading-snug text-fg text-pretty">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}
