'use client'

import { useEffect, useState } from 'react'
import { usePlayOnEnter } from '@/lib/use-play-on-enter'

export { ENTER_RATIO } from '@/lib/use-play-on-enter'

/** Long enough for the longest figure to finish drawing itself. */
export const ENTRANCE_MS = 3600

type PlayedFigureProps = {
  className?: string
  children: React.ReactNode
}

/**
 * A figure that draws itself once, the first time it scrolls into view
 * (lib/use-play-on-enter.ts). The drawing is CSS (styles/globals.css, "Drawn
 * figures"), and hovering or focusing the entry draws it again. Once the
 * entrance has run the figure is marked `played` and is simply complete, so
 * the entrance cannot start over when a hover ends.
 */
export function PlayedFigure({ className, children }: PlayedFigureProps) {
  const [ref, phase] = usePlayOnEnter<HTMLElement>()
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    if (phase !== 'entered') return
    const timer = window.setTimeout(() => setFinished(true), ENTRANCE_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  return (
    <figure ref={ref} data-play={finished ? 'played' : phase} className={['drawn-figure', className].filter(Boolean).join(' ')}>
      {children}
    </figure>
  )
}
