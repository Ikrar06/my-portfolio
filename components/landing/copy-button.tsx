'use client'

import { useEffect, useRef, useState } from 'react'

/** How long the stamp stays before it goes, in ms: long enough to read one word. */
const STAYS_MS = 1600

/**
 * Copies `value` when pressed, and says so with a stamp that slams in beside
 * it and goes again (styles/sections.css, "Copy"). Where the clipboard is not
 * to be had, nothing is claimed: the address is a link right beside this.
 */
export function CopyButton({ value, label, done }: { value: string; label: string; done: string }) {
  /** How many times it has been copied; each time the stamp is struck anew. */
  const [struck, setStruck] = useState(0)
  const [shown, setShown] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      return
    }
    setStruck((count) => count + 1)
    setShown(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setShown(false), STAYS_MS)
  }

  return (
    <span className="copy">
      <button type="button" onClick={copy} className="copy-button">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
          <rect x="5.5" y="5.5" width="8" height="8" rx="2" />
          <path d="M10.5 3.5v-.25A1.75 1.75 0 0 0 8.75 1.5h-5.5A1.75 1.75 0 0 0 1.5 3.25v5.5c0 .97.78 1.75 1.75 1.75h.25" />
        </svg>
        {label}
      </button>
      {/* Always on the page, empty or not: a live region is only announced if it was there before its text. */}
      <span role="status" className="copy-said">
        {shown ? (
          <span key={struck} className="copy-stamp">
            {done}
          </span>
        ) : null}
      </span>
    </span>
  )
}
