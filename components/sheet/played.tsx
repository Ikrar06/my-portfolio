'use client'

import { usePlayOnEnter } from '@/lib/use-play-on-enter'

type PlayedProps = {
  className?: string
  children: React.ReactNode
}

/**
 * A block whose contents play an entrance once, when it scrolls into view. It
 * only reports the phase as `data-play`; what plays is CSS on its children.
 */
export function Played({ className, children }: PlayedProps) {
  const [ref, phase] = usePlayOnEnter<HTMLDivElement>()

  return (
    <div ref={ref} data-play={phase} className={className}>
      {children}
    </div>
  )
}
