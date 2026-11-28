import type { CSSProperties } from 'react'

type FigureFrameProps = {
  /** Figure number, for example "FIG. 02". */
  number: string
  caption: string
  children: React.ReactNode
  className?: string
}

/** A numbered figure: the drawing, then its number in the pixel face and a caption. */
export function FigureFrame({ number, caption, children, className }: FigureFrameProps) {
  return (
    <figure className={['drawn-figure', className].filter(Boolean).join(' ')}>
      {children}
      <figcaption className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-pixel text-figure text-fg">{number}</span>
        <span className="font-mono text-data text-muted">{caption}</span>
      </figcaption>
    </figure>
  )
}

/**
 * Props for a part of a drawing that appears at a given step. Parts with the
 * same step appear together; the sequence runs when the surrounding entry is
 * hovered or focused (styles/globals.css, "Drawn figures").
 */
export function step(n: number): { 'data-step': number; style: CSSProperties } {
  return { 'data-step': n, style: { '--step': String(n) } as CSSProperties }
}
