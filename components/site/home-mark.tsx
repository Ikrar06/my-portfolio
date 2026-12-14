'use client'

import { useState } from 'react'
import { Sel } from '@/components/brand/sel'
import { Wordmark } from '@/components/brand/wordmark'
import { Link } from '@/i18n/navigation'
import { HOME_MARK } from '@/lib/brand/home-mark'

/**
 * The way home: the horizontal lockup, set from its two parts so the wordmark
 * can shrink away and leave Sel. On a phone it is Sel alone. Sel blinks when a mouse comes near, which is
 * when it enters the space kept clear around the lockup.
 */
export function HomeMark({ label }: { label: string }) {
  const [visits, setVisits] = useState(0)

  return (
    <div
      className="mr-auto sm:-ml-3 sm:pl-3 sm:pr-8"
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') setVisits((count) => count + 1)
      }}
    >
      <Link href="/" aria-label={label} className="inline-flex h-[var(--header-height)] min-w-11 items-center">
        <span className="flex items-end" style={{ gap: HOME_MARK.gap }}>
          <Sel size={HOME_MARK.sel} blinks={visits} />
          <span className="home-word">
            <Wordmark size={HOME_MARK.word} />
          </span>
        </span>
      </Link>
    </div>
  )
}
