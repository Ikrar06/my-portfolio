'use client'

import { useEffect, useRef, useState } from 'react'
import { BackArrow, SlideArrow } from '@/components/sheet/arrow'
import { isCalm } from '@/lib/motion/calm'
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

const BUTTON = 'strip-button'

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
    const calm = isCalm()
    element.scrollBy({ left: direction * element.clientWidth * 0.85, behavior: calm ? 'auto' : 'smooth' })
  }

  const overflows = reading.share < 0.999
  // At an end a button is marked as unavailable but stays in the tab order, so the keyboard focus is not dropped under the person who just pressed it.
  const atStart = reading.position <= 0.005
  const atEnd = reading.position >= 0.995

  return (
    <div className="mt-6">
      <div ref={row} data-strip data-enhanced={hydrated ? '' : undefined} role="region" aria-label={label} tabIndex={0} className="gallery-strip">
        {children}
      </div>
      {hydrated && overflows ? (
        <div className="mt-2 flex items-center gap-4">
          <button type="button" aria-label={previousLabel} aria-disabled={atStart} onClick={() => (atStart ? undefined : move(-1))} className={BUTTON}>
            <BackArrow />
          </button>
          <div aria-hidden="true" className="strip-track">
            <span
              data-strip-thumb
              className="strip-thumb"
              style={{ width: `${reading.share * 100}%`, left: `${reading.position * (1 - reading.share) * 100}%` }}
            />
          </div>
          <button type="button" aria-label={nextLabel} aria-disabled={atEnd} onClick={() => (atEnd ? undefined : move(1))} className={BUTTON}>
            <SlideArrow />
          </button>
        </div>
      ) : null}
    </div>
  )
}
