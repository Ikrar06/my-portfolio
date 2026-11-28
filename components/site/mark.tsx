/**
 * The site mark: a capital I drawn on a 16 by 16 pixel grid, with one accent
 * pixel block. The same drawing is the favicon (app/icon.svg).
 */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges" className={className}>
      <rect width="16" height="16" fill="var(--fg)" />
      <path d="M4 3h8v2h-3v6h3v2H4v-2h3V5H4z" fill="var(--bg)" />
      <rect x="12" y="1" width="3" height="3" fill="var(--accent)" />
    </svg>
  )
}
