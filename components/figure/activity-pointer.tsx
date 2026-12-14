'use client'

import { useEffect, useRef } from 'react'

/**
 * Names the day under the pointer in FIG. 05. Each day carries its words in
 * `data-label`; the figure has one line of text for them (`data-readout`,
 * which rests on the busiest day, `data-rest`), and the day pointed at is
 * marked `data-pointed`, which rings it. Both are written straight into the
 * page, so pointing re-renders nothing. A tap names a day too, and the name
 * stays until another tap, since a finger does not leave the way a mouse does.
 */
export function ActivityPointer({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return
    let pointed: Element | null = null

    const show = (day: Element | null) => {
      if (day === pointed) return
      pointed?.removeAttribute('data-pointed')
      day?.setAttribute('data-pointed', '')
      pointed = day
      const readout = root.querySelector('[data-readout]')
      if (readout) readout.textContent = day?.getAttribute('data-label') ?? readout.getAttribute('data-rest') ?? ''
    }

    const over = (event: PointerEvent) => show((event.target as Element).closest('[data-day]'))
    const leave = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') show(null)
    }
    root.addEventListener('pointerover', over)
    root.addEventListener('pointerleave', leave)
    return () => {
      root.removeEventListener('pointerover', over)
      root.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div ref={ref} className="contents">
      {children}
    </div>
  )
}
