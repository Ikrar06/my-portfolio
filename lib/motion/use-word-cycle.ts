import { useEffect, useState } from 'react'
import { dur, selTiming } from '@/lib/motion/tokens'

/** Between two words the brackets close around the eyes, which blink once. */
export type WordTurn = { index: number; phase: 'word' | 'eyes' }

const FIRST: WordTurn = { index: 0, phase: 'word' }

/** What comes after a turn. */
export const nextTurn = ({ index, phase }: WordTurn, count: number): WordTurn =>
  phase === 'word' ? { index, phase: 'eyes' } : { index: (index + 1) % count, phase: 'word' }

/** Seconds a turn lasts. The very first word also waits for the headline to rise. */
export const turnLength = (turn: WordTurn, opening: boolean) =>
  turn.phase === 'eyes' ? selTiming.eyesTurn : selTiming.contentIn + selTiming.hold + (opening ? dur.hero : 0)

/**
 * Whose turn it is. While `running` is false no word leaves; a change already
 * under way is finished first, so it always comes to rest on a whole word.
 */
export function useWordCycle(count: number, running: boolean): WordTurn {
  const [turn, setTurn] = useState(FIRST)
  const [opening, setOpening] = useState(true)

  useEffect(() => {
    if (turn.phase === 'word' && !running) return
    const timer = setTimeout(
      () => {
        setOpening(false)
        setTurn(nextTurn(turn, count))
      },
      turnLength(turn, opening) * 1000,
    )
    return () => clearTimeout(timer)
  }, [turn, count, running, opening])

  return turn
}
