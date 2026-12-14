import type { Fact } from '@/data/profile'

type TitleBlockProps = {
  facts: readonly Fact[]
  /** Accessible name for the list. */
  label: string
}

/**
 * The strip under the hero: the facts a reader looks for first, each in its
 * own cell. The labels stand there from the start and the values come in one
 * after another, the first time the strip is seen.
 */
export function TitleBlock({ facts, label }: TitleBlockProps) {
  return (
    <dl aria-label={label} className="title-block page-column grid gap-x-10 gap-y-8 pt-10 pb-[calc(2.5rem+var(--radius-card))] md:pt-14 md:pb-[calc(3.5rem+var(--radius-card))]">
      {facts.map((fact) => (
        <div key={fact.id} data-fact={fact.id} className="min-w-0">
          <dt className="font-mono text-label uppercase text-subtle">{fact.label}</dt>
          <dd data-reveal className="mt-1.5 text-small leading-snug text-fg text-pretty">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}
