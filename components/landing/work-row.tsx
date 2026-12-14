import { Chips } from '@/components/landing/chips'
import { SlideArrow } from '@/components/sheet/arrow'
import type { WorkEntry } from '@/data/work'
import { Link } from '@/i18n/navigation'

/**
 * One line of the list under the cards. The whole row is the link; pointed at
 * or focused, it fills with the brand orange from the left (styles/work.css).
 */
export function WorkRow({ work }: { work: WorkEntry }) {
  return (
    <li className="border-b border-line">
      <Link href={work.href} className="work-row">
        <span className="work-row-name text-body font-semibold text-fg">{work.name}</span>{' '}
        <Chips items={work.chips} className="work-row-kind" />{' '}
        <span className="work-row-fact text-small text-muted text-pretty">{work.fact}</span>{' '}
        <span className="work-row-year font-mono text-data text-muted">{work.year}</span>
        <span className="work-row-arrow text-fg">
          <SlideArrow />
        </span>
      </Link>
    </li>
  )
}
