import { WorkGlyph } from '@/components/figure/work-glyph'
import type { WorkEntry as Work } from '@/data/work'
import { Arrow } from '@/components/landing/work-entry'
import { Link } from '@/i18n/navigation'

/**
 * One line of the indexed list, led by the project's small drawing. The whole
 * row is the link; on hover or focus it inverts, ink for paper, and the
 * drawing keeps its own ground.
 */
export function WorkRow({ work }: { work: Work }) {
  return (
    <li className="border-b border-line">
      <Link
        href={work.href}
        className="work-row group grid items-center gap-x-6 gap-y-1 px-3 py-4 hover:bg-fg hover:text-bg focus-visible:bg-fg focus-visible:text-bg md:px-4"
      >
        <span className="work-row-glyph">
          <WorkGlyph slug={work.slug} />
        </span>
        <span className="work-row-name text-body font-semibold">{work.name}</span>
        <span className="work-row-kind font-mono text-data text-muted group-hover:text-bg group-focus-visible:text-bg">
          {work.kind}
        </span>
        <span className="work-row-fact text-small text-muted text-pretty group-hover:text-bg group-focus-visible:text-bg">
          {work.fact}
        </span>
        <span className="work-row-year font-mono text-data text-muted group-hover:text-bg group-focus-visible:text-bg">
          {work.year}
        </span>
        <span className="work-row-arrow">
          <Arrow />
        </span>
      </Link>
    </li>
  )
}
