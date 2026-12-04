'use client'

import { useEffect, useRef } from 'react'

/**
 * Names the day under the pointer in FIG. 05. Each day carries its words in
 * `data-label`; the drawing has one line of text for them (`data-readout`,
 * which rests on the busiest day, `data-rest`) and one outline that frames the
 * day pointed at (`data-cursor`). Both are written straight into the drawing,
 * so pointing re-renders nothing. A tap names a day too, and the name stays
 * until another tap, since a finger does not leave the way a mouse does.
 */
export function ActivityPointer({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return

    const show = (day: Element | null) => {
      for (const svg of root.querySelectorAll('svg')) {
        const here = day && svg.contains(day) ? day : null
        const readout = svg.querySelector('[data-readout]')
        if (readout) readout.textContent = here?.getAttribute('data-label') ?? readout.getAttribute('data-rest') ?? ''
        const cursor = svg.querySelector('[data-cursor]')
        if (!cursor) continue
        if (!here) {
          cursor.setAttribute('visibility', 'hidden')
          continue
        }
        const reach = Number(cursor.getAttribute('data-reach'))
        cursor.setAttribute('x', String(Number(here.getAttribute('x')) - reach))
        cursor.setAttribute('y', String(Number(here.getAttribute('y')) - reach))
        cursor.setAttribute('visibility', 'visible')
      }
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
