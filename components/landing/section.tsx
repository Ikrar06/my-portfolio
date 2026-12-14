import { CellMark } from '@/components/site/cell-mark'
import type { CellId } from '@/lib/motion/cells'

type SectionProps = {
  id: CellId
  title: string
  /** What the block stands on (styles/brand.css, "Roles"). Neighbours stand on different grounds. */
  ground: 'page' | 'contrast' | 'raised' | 'signal'
  children: React.ReactNode
}

/**
 * A section of the landing page: a block of colour across the whole window
 * that slides over the one before it, and in it a heading and the content on
 * the page's column. Where there is no rail, the section's marker stands
 * beside its heading.
 */
export function Section({ id, title, ground, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} data-ground={ground} data-sweep>
      <div className="page-column py-section">
        <div className="flex items-start gap-3 pb-10 md:pb-14">
          {/* As tall as the heading's first line, so the marker sits in its middle however the heading wraps. */}
          <span className="flex h-[1lh] items-center text-h2 lg:hidden">
            <CellMark cell={id} place="title" />
          </span>
          <h2 id={`${id}-title`} className="section-title min-w-0 text-h2 text-balance">
            <span data-reveal="print" className="block">
              {title}
            </span>
          </h2>
        </div>
        {children}
      </div>
    </section>
  )
}
