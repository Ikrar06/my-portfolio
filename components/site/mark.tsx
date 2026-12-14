/**
 * The site mark: figure zero in little, a block of three plates seen from
 * above, its top in the accent. Drawn on a 32 by 32 pixel grid with square
 * edges, so it is crisp at 32 CSS pixels (and 16, at twice the density). In
 * the header it stands on the page in the theme's own colours. The browser
 * and home-screen icons are already Sel (components/brand/sel.tsx), which
 * takes this mark's place in the header too in phase 2 of the redesign.
 */
const TOP = 'M14 2h4v1h-4zM12 3h8v1h-8zM10 4h12v1h-12zM8 5h16v1h-16zM6 6h20v1h-20zM4 7h24v1h-24zM2 8h28v1h-28zM4 9h24v1h-24zM6 10h20v1h-20zM8 11h16v1h-16zM10 12h12v1h-12zM12 13h8v1h-8zM14 14h4v1h-4z'
const LEFT = 'M2 9h2v1h-2zM2 10h4v1h-4zM2 11h6v1h-6zM2 12h8v1h-8zM4 13h8v1h-8zM2 14h2v1h-2zM6 14h8v1h-8zM2 15h4v1h-4zM8 15h8v1h-8zM2 16h6v1h-6zM10 16h6v1h-6zM2 17h8v1h-8zM12 17h4v1h-4zM4 18h8v1h-8zM14 18h2v1h-2zM2 19h2v1h-2zM6 19h8v1h-8zM2 20h4v1h-4zM8 20h8v1h-8zM2 21h6v1h-6zM10 21h6v1h-6zM2 22h8v1h-8zM12 22h4v1h-4zM4 23h8v1h-8zM14 23h2v1h-2zM6 24h8v1h-8zM8 25h8v1h-8zM10 26h6v1h-6zM12 27h4v1h-4zM14 28h2v1h-2z'
const RIGHT = 'M28 9h2v1h-2zM26 10h4v1h-4zM24 11h6v1h-6zM22 12h8v1h-8zM20 13h8v1h-8zM18 14h8v1h-8zM28 14h2v1h-2zM16 15h8v1h-8zM26 15h4v1h-4zM16 16h6v1h-6zM24 16h6v1h-6zM16 17h4v1h-4zM22 17h8v1h-8zM16 18h2v1h-2zM20 18h8v1h-8zM18 19h8v1h-8zM28 19h2v1h-2zM16 20h8v1h-8zM26 20h4v1h-4zM16 21h6v1h-6zM24 21h6v1h-6zM16 22h4v1h-4zM22 22h8v1h-8zM16 23h2v1h-2zM20 23h8v1h-8zM18 24h8v1h-8zM16 25h8v1h-8zM16 26h6v1h-6zM16 27h4v1h-4zM16 28h2v1h-2z'

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges" className={className}>
      <path d={TOP} fill="var(--accent)" />
      <path d={LEFT} fill="var(--fg)" />
      <path d={RIGHT} fill="var(--subtle)" />
    </svg>
  )
}
