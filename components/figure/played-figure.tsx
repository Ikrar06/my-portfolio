'use client'

import { m } from 'motion/react'
import { useEffect, useState, type CSSProperties } from 'react'
import { useFigureOpen } from '@/components/figure/use-figure-open'
import { usePlayOnEnter } from '@/lib/use-play-on-enter'

export { ENTER_RATIO } from '@/lib/use-play-on-enter'

/** Long enough for the longest figure to finish drawing itself. */
export const ENTRANCE_MS = 3600

type PlayedFigureProps = {
  className?: string
  /** Whether it comes apart while its entry is pointed at. */
  opens?: boolean
  children: React.ReactNode
}

/**
 * A figure that draws itself once, the first time it scrolls into view
 * (lib/use-play-on-enter.ts), and comes apart like figure zero while its
 * entry is pointed at or focused (use-figure-open.ts). The drawing and the
 * coming apart are CSS (styles/globals.css, "Drawn figures"), read from the
 * --open, --px and --py this sets. Once the entrance has run the figure is
 * marked `played` and is simply complete.
 */
export function PlayedFigure({ className, opens = true, children }: PlayedFigureProps) {
  const [ref, phase] = usePlayOnEnter<HTMLElement>()
  const [finished, setFinished] = useState(false)
  const { open, px, py } = useFigureOpen(ref, opens)

  useEffect(() => {
    if (phase !== 'entered') return
    const timer = window.setTimeout(() => setFinished(true), ENTRANCE_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  return (
    <m.figure
      ref={ref}
      data-play={finished ? 'played' : phase}
      className={['drawn-figure', className].filter(Boolean).join(' ')}
      style={{ '--open': open, '--px': px, '--py': py } as unknown as CSSProperties}
    >
      {children}
    </m.figure>
  )
}
