import { Chips } from '@/components/landing/chips'
import { SlideArrow } from '@/components/sheet/arrow'
import type { WorkEntry } from '@/data/work'
import { Link } from '@/i18n/navigation'

/**
 * One line of the list under the cards. The whole row is the link; pointed at
 * or focused, the list's one highlight slides under it (work-list.tsx). `lang`
 * is for a row whose words are in another language than the page.
 */
export function WorkRow({ work, lang }: { work: WorkEntry; lang?: string }) {
  return (
    <li className="border-b border-line">
      <Link href={work.href} lang={lang} className="work-row">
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
