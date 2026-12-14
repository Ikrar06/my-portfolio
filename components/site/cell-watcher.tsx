'use client'

import { useEffect } from 'react'
import { watchCells } from '@/lib/motion/cells'

/** Follows which section of the landing page is being read, for as long as that page is open. Renders nothing. */
export function CellWatcher() {
  useEffect(() => watchCells(), [])
  return null
}
