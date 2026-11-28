import type { CSSProperties } from 'react'

type MarkerProps = { kind: 'problem' | 'done' }

/** Cells of a 16-unit square, drawn two units wide so the glyph is aliased like the figures. */
const GLYPH: Record<MarkerProps['kind'], ReadonlyArray<readonly [x: number, y: number, width: number, height: number]>> = {
  problem: [
    [7, 3, 2, 6],
    [7, 11, 2, 2],
  ],
  done: [
    [3, 8, 2, 2],
    [5, 10, 2, 2],
    [7, 8, 2, 2],
    [9, 6, 2, 2],
    [11, 4, 2, 2],
  ],
}

/**
 * A small square that marks a message as a problem or as done. It is decoration:
 * the words beside it carry the meaning, so it is hidden from assistive technology.
 */
export function Marker({ kind }: MarkerProps) {
  return (
    <svg
      aria-hidden="true"
      data-marker={kind}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`mt-[0.2em] size-4 shrink-0 ${kind === 'done' ? 'bg-accent fill-on-accent' : 'bg-fg fill-bg'}`}
    >
      {GLYPH[kind].map(([x, y, width, height], cell) => (
        // The check is drawn cell by cell, left to right; a problem is shown at once.
        <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} style={kind === 'done' ? ({ '--cell': String(cell) } as CSSProperties) : undefined} />
      ))}
    </svg>
  )
}
