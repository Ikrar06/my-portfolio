/** `full` is for the rare figure that spans the whole sheet on a wide screen. */
export type DrawingLayout = 'full' | 'wide' | 'narrow'

/** Narrow enough for a 360px phone with the page's side padding, and a multiple of the 4-unit dot tile. */
export const NARROW_WIDTH = 304
export const WIDE_WIDTH = 576

type DrawingProps = {
  layout: DrawingLayout
  width: number
  height: number
  /** What the drawing shows, in words. */
  label: string
  /** Aliased edges, for drawings made of horizontals and verticals. */
  crisp?: boolean
  /** Which screens show this layout, in place of the usual split at 40rem. */
  shownOn?: string
  children: React.ReactNode
}

const VISIBILITY: Record<DrawingLayout, string> = { full: 'hidden xl:block', wide: 'hidden sm:block', narrow: 'sm:hidden' }

/**
 * One layout of a figure, drawn at one unit per screen pixel so small labels
 * stay sharp. A figure renders a wide and a narrow drawing; CSS shows the one
 * that fits, and the other is out of the accessibility tree.
 */
export function Drawing({ layout, width, height, label, crisp = false, shownOn, children }: DrawingProps) {
  return (
    <svg
      role="img"
      aria-label={label}
      data-layout={layout}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering={crisp ? 'crispEdges' : undefined}
      className={`${shownOn ?? VISIBILITY[layout]} h-auto max-w-full`}
    >
      {children}
    </svg>
  )
}

/** The ruled field a drawing sits in. It spans the column; the drawing keeps its own size, centred. */
export function Sheet({ children }: { children: React.ReactNode }) {
  return (
    <div data-resolve className="flex justify-center border border-line">
      {children}
    </div>
  )
}

/** Which layout a Field shows: by the room the figure has, not by the screen. The narrow one may grow a little to fill it. */
export const FITTED: Record<'wide' | 'narrow', string> = {
  wide: 'mx-auto w-full hidden @min-[32rem]:block',
  narrow: 'mx-auto w-full @min-[32rem]:hidden',
}

/** An open field for a drawing of plain shapes: no rule around it, and the drawing is scaled to it. */
export function Field({ children }: { children: React.ReactNode }) {
  return <div className="@container">{children}</div>
}
