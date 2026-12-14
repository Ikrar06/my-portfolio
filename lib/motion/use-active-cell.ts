import { useSyncExternalStore } from 'react'
import { getActiveCell, getServerCell, subscribeCells } from '@/lib/motion/cells'

/** The place in CELLS of the section of the landing page that is being read. */
export const useActiveCell = () => useSyncExternalStore(subscribeCells, getActiveCell, getServerCell)
