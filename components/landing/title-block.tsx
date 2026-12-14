import type { CSSProperties } from 'react'
import type { Fact } from '@/data/profile'

type TitleBlockProps = {
  facts: readonly Fact[]
  /** Accessible name for the list. */
  label: string
}

/**
 * The strip under the hero: the facts a reader looks for first, each in its
 * own cell. The labels stand there from the start and the values come in one
 * after another, as the page opens.
 */
export function TitleBlock({ facts, label }: TitleBlockProps) {
  return (
    <dl aria-label={label} className="title-block page-column">
      {facts.map((fact, place) => (
        <div key={fact.id} data-fact={fact.id} className="min-w-0" style={{ gridArea: fact.id, '--place': place } as CSSProperties}>
          <dt className="font-mono text-label uppercase text-subtle">{fact.label}</dt>
          <dd className="text-fg text-pretty">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}
