import { rampCells } from '@/lib/dither/core'

type RampPatternProps = {
  id: string
  /** Where the ramp starts, in the drawing's units: the top edge of the shape it fills. */
  y: number
  /** How far down the ramp runs, in the drawing's units. */
  height: number
  /** Tone at the top and at the foot, from 0 to 1. */
  from: number
  to: number
  /** Size of one cell in the drawing's units. */
  cell?: number
  /** Tailwind fill class for the cells. */
  className?: string
}

/**
 * An SVG fill of ordered dither whose density changes from the top of a shape
 * to its foot: tone that falls off like light, in place of an even screen of
 * dots. It repeats across and runs once down (lib/dither/core.ts).
 */
export function RampPattern({ id, y, height, from, to, cell = 2, className = 'fill-accent-dot' }: RampPatternProps) {
  const rows = Math.max(1, Math.round(height / cell))
  return (
    <pattern id={id} x={0} y={y} width={cell * 8} height={rows * cell} patternUnits="userSpaceOnUse">
      {rampCells({ columns: 8, rows, from, to }).map(({ column, row }) => (
        <rect key={`${column}-${row}`} x={column * cell} y={row * cell} width={cell} height={cell} className={className} />
      ))}
    </pattern>
  )
}
