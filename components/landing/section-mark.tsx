'use client'

import { useEffect, useRef, useState } from 'react'
import { Sel } from '@/components/brand/sel'
import { afterLoad, ENTRY_MARGIN, LATE_MS, reached } from '@/lib/motion/arrive'
import { selTiming } from '@/lib/motion/tokens'
import { useCalm } from '@/lib/motion/calm'

/** `server` is the page as it is sent: the number is in it, for whoever has no script or wants less motion. */
type Phase = 'server' | 'empty' | 'running' | 'done' | 'passed'

/** The star has left by the end of `cellRun`, so it starts to leave that much sooner. */
const RUN_MS = (selTiming.cellRun - selTiming.contentOut) * 1000

/**
 * The marker beside a section's title: empty brackets until the title comes
 * into the window, a star while the section makes its entrance, then the
 * section's number for good. The title of a page has no number: there the
 * marker ends as Sel itself, which blinks and looks at the pointer. It is
 * decoration and leads nowhere.
 */
export function SectionMark({ number }: { number?: number }) {
  const mark = useRef<HTMLSpanElement>(null)
  const calm = useCalm()
  const [phase, setPhase] = useState<Phase>('server')

  useEffect(() => {
    if (calm || !mark.current || typeof IntersectionObserver !== 'function') return
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)
        if (!entry) return
        // Already above the window, as after a jump further down: it was passed, not reached.
        const passed = entry.boundingClientRect.bottom < 0
        if (!entry.isIntersecting && !passed) return setPhase('empty')
        observer.disconnect()
        setPhase(passed ? 'passed' : 'running')
        if (!passed) timer = setTimeout(() => setPhase('done'), RUN_MS)
      },
      { rootMargin: ENTRY_MARGIN },
    )
    observer.observe(mark.current)
    // No report, as in a tab that never paints: in or above the window, the number is simply there.
    const node = mark.current
    const cancel = afterLoad(LATE_MS, () => {
      if (!reached(node)) return
      observer.disconnect()
      setPhase((now) => (now === 'server' || now === 'empty' ? 'passed' : now))
    })
    return () => {
      cancel()
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [calm])

  const numbered = calm || phase === 'done' || phase === 'passed'
  return (
    <span ref={mark} aria-hidden="true" data-phase={numbered ? 'done' : phase} className="section-mark text-h2">
      {/* Passed, it is drawn anew: the number is simply there and does not rise into place. */}
      <Sel key={phase === 'passed' ? 'passed' : 'reached'} content={numbered || phase === 'server' ? (number ?? 'eyes') : phase} size={28} followCursor idleBlink />
    </span>
  )
}
