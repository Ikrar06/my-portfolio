import { useEffect, useState } from 'react'
import { dur, selTiming } from '@/lib/motion/tokens'

/** The eyes have their turn before every word; `index` is then the word to come. */
export type WordTurn = { index: number; phase: 'word' | 'eyes' }

const FIRST: WordTurn = { index: 0, phase: 'eyes' }

/** What comes after a turn. */
export const nextTurn = ({ index, phase }: WordTurn, count: number): WordTurn =>
  phase === 'eyes' ? { index, phase: 'word' } : { index: (index + 1) % count, phase: 'eyes' }

/** Seconds before what a turn shows is in its place. The very first one waits for the headline to rise. */
export const arrival = (phase: WordTurn['phase'], opening: boolean) => {
  if (phase === 'word') return selTiming.eyesOut + selTiming.bracketLead + selTiming.contentIn
  return opening ? dur.hero : selTiming.eyesIn
}

const held = (phase: WordTurn['phase']) => (phase === 'word' ? selTiming.hold : selTiming.eyesHold)

/**
 * Whose turn it is, and whether it is still the first. While `running` is
 * false whatever is shown stays; running again gives it a whole turn.
 */
export function useWordCycle(count: number, running: boolean): WordTurn & { opening: boolean } {
  const [turn, setTurn] = useState(FIRST)
  const [opening, setOpening] = useState(true)

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(
      () => {
        setOpening(false)
        setTurn(nextTurn(turn, count))
      },
      (arrival(turn.phase, opening) + held(turn.phase)) * 1000,
    )
    return () => clearTimeout(timer)
  }, [turn, count, running, opening])

  return { ...turn, opening }
}
