'use client'

import { usePlayOnEnter } from '@/lib/use-play-on-enter'

export { ENTER_RATIO } from '@/lib/use-play-on-enter'

type PlayedFigureProps = {
  className?: string
  children: React.ReactNode
}

/**
 * A figure that plays its steps once, the first time it scrolls into view
 * (lib/use-play-on-enter.ts). The steps themselves are CSS (styles/globals.css,
 * "Drawn figures"), and hovering or focusing the entry replays them.
 */
export function PlayedFigure({ className, children }: PlayedFigureProps) {
  const [ref, phase] = usePlayOnEnter<HTMLElement>()

  return (
    <figure ref={ref} data-play={phase} className={['drawn-figure', className].filter(Boolean).join(' ')}>
      {children}
    </figure>
  )
}
