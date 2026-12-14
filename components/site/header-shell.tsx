'use client'

import { useEffect, useState } from 'react'
import { followScroll, type Compact } from '@/lib/motion/compact'

/** The header's frame. It only says which way the page is moving; what that looks like is CSS (styles/shell.css). */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    let state: Compact = { y: window.scrollY, compact: false }
    const onScroll = () => {
      state = followScroll(state, window.scrollY)
      // The same answer again does not render anything.
      setCompact(state.compact)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header data-compact={compact ? '' : undefined} className="site-header [&_:focus-visible]:-outline-offset-2">
      {children}
    </header>
  )
}
