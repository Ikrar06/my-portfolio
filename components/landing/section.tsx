import { SectionMark } from '@/components/landing/section-mark'
import { CELLS, type CellId } from '@/lib/motion/cells'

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
 * the page's column. The section's marker stands beside its heading; the
 * hero has none, so the first section after it is 1.
 */
export function Section({ id, title, ground, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} data-ground={ground} data-sweep>
      <div className="page-column py-section">
        <div className="relative pb-10 md:pb-14">
          <SectionMark number={CELLS.indexOf(id)} />
          <h2 id={`${id}-title`} className="section-title text-h2 text-balance">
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
