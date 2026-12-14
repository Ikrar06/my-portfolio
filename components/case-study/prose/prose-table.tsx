'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Locale } from '@/i18n/routing'
import { proseCopy } from './copy'

/**
 * A table of a study, kept a data table (styles/study.css sets it). Its rows
 * arrive one after another the first time it comes into view (styles/flow.css,
 * marked seen by lib/motion/arrive.ts). When it is wider than the column it
 * scrolls sideways: then the box can take the keyboard focus, so the arrow keys
 * scroll it, it is named for a screen reader, and a hint under it says so.
 */

type ProseTableProps = { children?: ReactNode; locale: Locale }

/** Whether the box is wider inside than it is: kept up to date as the page is resized. */
function useOverflow(box: React.RefObject<HTMLDivElement | null>): boolean {
  const [overflows, setOverflows] = useState(false)
  useEffect(() => {
    const element = box.current
    if (!element || typeof ResizeObserver !== 'function') return
    const measure = () => setOverflows(element.scrollWidth > element.clientWidth + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => observer.disconnect()
  }, [box])
  return overflows
}

export function ProseTable({ children, locale }: ProseTableProps) {
  const box = useRef<HTMLDivElement>(null)
  const overflows = useOverflow(box)
  const copy = proseCopy(locale)
  return (
    <div className="prose-table" data-reveal="table">
      <div
        ref={box}
        className="prose-table-scroll"
        tabIndex={overflows ? 0 : undefined}
        role={overflows ? 'region' : undefined}
        aria-label={overflows ? copy.tableLabel : undefined}
      >
        {children}
      </div>
      {overflows ? (
        <p aria-hidden="true" className="prose-table-hint">
          {copy.tableHint}
          <svg viewBox="0 0 16 12" focusable="false">
            <path d="M2 6 H13 M9 2 L13 6 L9 10" />
          </svg>
        </p>
      ) : null}
    </div>
  )
}
