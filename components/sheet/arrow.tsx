const PIXELS = 'M0 5h8V3h1v1h1v1h1v2h-1v1H9v1H8V7H0z'

type ArrowProps = { className?: string }

/** A right-pointing arrow drawn on a pixel grid, as the pages outside the landing page still use it. */
export function Arrow({ className = '' }: ArrowProps) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges" className={`arrow-step size-3 shrink-0 fill-current ${className}`}>
      <path d={PIXELS} />
    </svg>
  )
}

/** The same arrow pointing back, for the way out of a page. It does not step: it leads away, not in. */
export function BackArrow({ className = '' }: ArrowProps) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges" className={`size-3 shrink-0 -scale-x-100 fill-current ${className}`}>
      <path d={PIXELS} />
    </svg>
  )
}

/** A round-ended arrow of one line, like the figures. It slides ahead when its card or its row is pointed at (styles/work.css). */
export function SlideArrow({ className = '' }: ArrowProps) {
  return (
    <svg
      viewBox="0 0 20 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`arrow-slide h-4 w-5 shrink-0 ${className}`}
    >
      <path d="M2 8h16M12 2l6 6-6 6" />
    </svg>
  )
}

/** A round-ended arrow that points up and out, for a link that leaves the site. It leans a little further out under the pointer (styles/sections.css). */
export function OutArrow({ className = '' }: ArrowProps) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`arrow-out size-4 shrink-0 ${className}`}>
      <path d="M4 12 12 4M5.5 4H12v6.5" />
    </svg>
  )
}
