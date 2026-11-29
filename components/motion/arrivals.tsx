'use client'

import { useEffect } from 'react'
import { usePathname } from '@/i18n/navigation'
import { watchArrivals, watchHero } from '@/lib/motion/arrive'

declare global {
  interface Window {
    /** Set once this script is watching, so the rescue in the document head stands down. */
    __arriving?: boolean
  }
}

/**
 * Lets the blocks of the current page arrive as they come into view
 * (lib/motion/arrive.ts). It renders nothing, and starts over on every page.
 */
export function Arrivals() {
  const pathname = usePathname()

  useEffect(() => {
    window.__arriving = true
    const stopArrivals = watchArrivals()
    const stopHero = watchHero()
    return () => {
      stopArrivals()
      stopHero()
    }
  }, [pathname])

  return null
}
