import { SectionMark } from '@/components/landing/section-mark'

type MarkedTitleProps = {
  /** `h1` for the title of a page, `h2` for a section of it. */
  as?: 'h1' | 'h2'
  id?: string
  /** The section's number. A page title has none: its marker is Sel itself. */
  number?: number
  /** The language of the title, when it is not the page's. */
  lang?: string
  className?: string
  children: React.ReactNode
}

/**
 * A title with Sel's marker beside it, as the sections of the landing page
 * have (components/landing/section.tsx): brackets, a star while the title is
 * printed row by row, then the section's number, or Sel's eyes for the title
 * of a page.
 */
export function MarkedTitle({ as: Tag = 'h2', id, number, lang, className = '', children }: MarkedTitleProps) {
  return (
    <div className={`relative ${className}`}>
      <SectionMark number={number} />
      <Tag id={id} lang={lang} className="section-title text-h2 text-balance">
        <span data-reveal="print" className="block">
          {children}
        </span>
      </Tag>
    </div>
  )
}
