'use client'

import { useEffect, useRef, useState } from 'react'
import { Arrow, BackArrow } from '@/components/landing/work-entry'
import { useHydrated } from '@/lib/use-hydrated'

type GalleryStripProps = {
  /** What the row holds, for assistive technology. */
  label: string
  previousLabel: string
  nextLabel: string
  children: React.ReactNode
}

/** Where the row is scrolled to and how much of it is on screen, both from 0 to 1. */
type Reading = { position: number; share: number }

const BUTTON =
  'inline-flex size-11 shrink-0 items-center justify-center border border-fg text-fg hover:bg-fg hover:text-bg disabled:border-line disabled:text-subtle disabled:hover:bg-transparent disabled:hover:text-subtle'

const read = (row: HTMLElement): Reading => {
  const hidden = row.scrollWidth - row.clientWidth
  return { position: hidden > 0 ? Math.min(1, row.scrollLeft / hidden) : 0, share: Math.min(1, row.clientWidth / Math.max(1, row.scrollWidth)) }
}

/**
 * A row that scrolls sideways, with its own bar and two arrow buttons in
 * place of the browser's scrollbar, so it is plain that there is more to the
 * right. Without JavaScript the row still scrolls, with the browser's thin
 * bar and no buttons.
 */
export function GalleryStrip({ label, previousLabel, nextLabel, children }: GalleryStripProps) {
  const row = useRef<HTMLDivElement>(null)
  const hydrated = useHydrated()
  const [reading, setReading] = useState<Reading>({ position: 0, share: 1 })

  useEffect(() => {
    const element = row.current
    if (!element) return
    const update = () => setReading(read(element))
    element.addEventListener('scroll', update, { passive: true })
    // The row grows as its images load, and changes with the window: measure again each time.
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null
    observer?.observe(element)
    if (element.firstElementChild) observer?.observe(element.firstElementChild)
    return () => {
      element.removeEventListener('scroll', update)
      observer?.disconnect()
    }
  }, [])

  const move = (direction: -1 | 1) => {
    const element = row.current
    if (!element) return
    const calm = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollBy({ left: direction * element.clientWidth * 0.85, behavior: calm ? 'auto' : 'smooth' })
  }

  const overflows = reading.share < 0.999

  return (
    <div className="mt-6">
      <div ref={row} data-strip data-enhanced={hydrated ? '' : undefined} role="region" aria-label={label} tabIndex={0} className="gallery-strip">
        {children}
      </div>
      {hydrated && overflows ? (
        <div className="mt-2 flex items-center gap-4">
          <button type="button" aria-label={previousLabel} disabled={reading.position <= 0.005} onClick={() => move(-1)} className={BUTTON}>
            <BackArrow />
          </button>
          <div aria-hidden="true" className="relative h-px flex-1 bg-line">
            <span
              data-strip-thumb
              className="absolute top-[-1px] h-[3px] bg-fg"
              style={{ width: `${reading.share * 100}%`, left: `${reading.position * (1 - reading.share) * 100}%` }}
            />
          </div>
          <button type="button" aria-label={nextLabel} disabled={reading.position >= 0.995} onClick={() => move(1)} className={BUTTON}>
            <Arrow />
          </button>
        </div>
      ) : null}
    </div>
  )
}
