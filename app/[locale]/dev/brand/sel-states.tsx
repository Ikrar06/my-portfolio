'use client'

import { useState } from 'react'
import { Sel } from '@/components/brand/sel'

const STATES = ['eyes', 'running', 3] as const

/** Steps Sel through its three states, to judge the change from one to the next. */
export function SelStates() {
  const [index, setIndex] = useState(0)
  const content = STATES[index]

  return (
    <button
      type="button"
      onClick={() => setIndex((current) => (current + 1) % STATES.length)}
      className="inline-flex min-h-11 items-center gap-6 rounded-button border-2 border-[var(--fg)] px-5 py-4 font-medium focus-visible:outline-[var(--fg)]"
    >
      <Sel size={64} content={content} idleBlink />
      Next state
    </button>
  )
}
