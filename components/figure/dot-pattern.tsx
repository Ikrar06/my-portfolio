import { inkedCells } from '@/lib/design/bayer'

type DotPatternProps = {
  id: string
  /** Dots inked out of 16. */
  density: number
  /** Size of one dot in SVG units. */
  dot?: number
  /** Tailwind fill class for the dots. */
  className?: string
}

/** An SVG fill pattern of evenly spread dots, used wherever a drawing needs tone. */
export function DotPattern({ id, density, dot = 2, className = 'fill-fg' }: DotPatternProps) {
  return (
    <pattern id={id} width={dot * 4} height={dot * 4} patternUnits="userSpaceOnUse">
      {inkedCells(density).map(({ column, row }) => (
        <rect key={`${column}-${row}`} x={column * dot} y={row * dot} width={dot} height={dot} className={className} />
      ))}
    </pattern>
  )
}
