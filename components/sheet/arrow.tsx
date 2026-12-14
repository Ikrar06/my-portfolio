type ArrowProps = { className?: string }

const LINE = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** A round-ended arrow of one line, like the figures. It slides ahead when its card or its row is pointed at (styles/work.css). */
export function SlideArrow({ className = '' }: ArrowProps) {
  return (
    <svg viewBox="0 0 20 16" aria-hidden="true" {...LINE} className={`arrow-slide h-4 w-5 shrink-0 ${className}`}>
      <path d="M2 8h16M12 2l6 6-6 6" />
    </svg>
  )
}

/** The same arrow pointing back, for the way out of a page or to what came before. It slides back under the pointer (styles/study.css). */
export function BackArrow({ className = '' }: ArrowProps) {
  return (
    <svg viewBox="0 0 20 16" aria-hidden="true" {...LINE} className={`arrow-back h-4 w-5 shrink-0 ${className}`}>
      <path d="M18 8H2M8 2 2 8l6 6" />
    </svg>
  )
}

/** A round-ended arrow that points up and out, for a link that leaves the site. It leans a little further out under the pointer (styles/sections.css). */
export function OutArrow({ className = '' }: ArrowProps) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" {...LINE} className={`arrow-out size-4 shrink-0 ${className}`}>
      <path d="M4 12 12 4M5.5 4H12v6.5" />
    </svg>
  )
}
