import { useSyncExternalStore } from 'react'
import { getCells, getServerCells, subscribeCells } from '@/lib/motion/cells'

/** Which section of the landing page is being read, and which have been. */
export const useCells = () => useSyncExternalStore(subscribeCells, getCells, getServerCells)
