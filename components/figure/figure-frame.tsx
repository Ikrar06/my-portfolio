import type { CSSProperties } from 'react'
import { PlayedFigure } from '@/components/figure/played-figure'

type FigureFrameProps = {
  /** Figure number, for example "FIG. 02". */
  number: string
  caption: string
  children: React.ReactNode
  className?: string
  /** Whether it comes apart while its entry is pointed at (use-figure-open.ts). */
  opens?: boolean
}

/** A numbered figure: the drawing, then its number in the pixel face and a caption. */
export function FigureFrame({ number, caption, children, className, opens }: FigureFrameProps) {
  return (
    <PlayedFigure className={className} opens={opens}>
      {children}
      <figcaption className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-pixel text-figure text-fg">{number}</span>
        <span className="font-mono text-data text-muted">{caption}</span>
      </figcaption>
    </PlayedFigure>
  )
}

/**
 * How a part of a drawing arrives. `pop`: it appears, rising a little. `mark`:
 * it grows from its centre, for the small squares. `line`: it is drawn from
 * its start to its end. `grow`: it rises from its foot, for bars. `wipe`: it
 * is laid down from left to right. `fall`: it is laid down from the top.
 */
export type Draw = 'pop' | 'mark' | 'line' | 'grow' | 'wipe' | 'fall'

type StepProps = { 'data-step': number; 'data-draw': Draw; style: CSSProperties; pathLength?: number }

/**
 * Props for a part of a drawing that arrives at a given beat, in a given way.
 * Parts with the same beat arrive together; beats may be fractions, for a run
 * of many small parts. The sequence runs once when the figure scrolls into
 * view and again when the surrounding entry is hovered or focused
 * (styles/globals.css, "Drawn figures"). `duration`, in milliseconds, replaces
 * the default for that way of arriving.
 */
export function step(beat: number, draw: Draw = 'pop', duration?: number): StepProps {
  // Beats computed from an index are kept to two places, so 3 × 0.6 is 1.8 and not 1.7999999999999998.
  const n = Math.round(beat * 100) / 100
  const style = { '--step': String(n), ...(duration ? { '--figure-duration': `${duration}ms` } : {}) } as CSSProperties
  // A drawn line is measured as one unit long, so one dash can cover it whatever its real length.
  return { 'data-step': n, 'data-draw': draw, style, ...(draw === 'line' ? { pathLength: 1 } : {}) }
}
