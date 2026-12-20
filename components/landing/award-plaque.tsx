import { AwardTrophy } from '@/components/landing/trophy'
import { OutLink } from '@/components/sheet/out-link'
import type { Award, WorkEntry } from '@/data/work'

type AwardPlaqueProps = {
  award: Award
  facts: NonNullable<WorkEntry['sheet']>
  /** Accessible name for the facts. */
  label: string
}

/**
 * The win, set on a plaque at the foot of its card, on the ground opposite
 * the card's own: the trophy, the place at heading size, the event, and the
 * field it was chosen from. The rest of the facts stand beside it in cells.
 * The plaque arrives once, and the trophy plays as it does
 * (components/landing/trophy.tsx).
 */
export function AwardPlaque({ award, facts, label }: AwardPlaqueProps) {
  return (
    <div data-award-plaque data-reveal data-ground="contrast" className="award-plaque">
      <div className="award-plaque-win">
        <span className="award-trophy">
          <AwardTrophy />
        </span>
        <div className="min-w-0">
          <p className="award-place">{award.place}</p>
          <p className="award-event">{award.event}</p>
          <p className="award-field">{award.field}</p>
        </div>
      </div>
      <dl aria-label={label} className="award-plaque-facts">
        {facts.map((cell) => (
          <div key={cell.id} data-fact={cell.id} className="min-w-0">
            <dt className="font-mono text-label uppercase text-subtle">{cell.label}</dt>
            <dd className="mt-1.5 text-small leading-snug text-pretty">
              {cell.href ? (
                <span className="relative">
                  <OutLink href={cell.href}>{cell.value}</OutLink>
                </span>
              ) : (
                cell.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
