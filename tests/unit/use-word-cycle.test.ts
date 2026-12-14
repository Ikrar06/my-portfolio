// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dur, selTiming } from '@/lib/motion/tokens'
import { nextTurn, useWordCycle } from '@/lib/motion/use-word-cycle'

const WORD = (selTiming.contentIn + selTiming.hold) * 1000
const EYES = selTiming.eyesTurn * 1000
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('the turns of the words', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  const start = (running = true) => renderHook(({ running }) => useWordCycle(4, running), { initialProps: { running } })

  it('go word, eyes, next word, and round again', () => {
    const { result } = start()
    expect(result.current).toEqual({ index: 0, phase: 'word' })
    pass(WORD + dur.hero * 1000)
    expect(result.current).toEqual({ index: 0, phase: 'eyes' })
    const words = [1, 2, 3, 0, 1].map((index) => {
      pass(EYES)
      expect(result.current).toEqual({ index, phase: 'word' })
      pass(WORD - 1)
      expect(result.current.phase).toBe('word')
      pass(1)
      return result.current.phase
    })
    expect(new Set(words)).toEqual(new Set(['eyes']))
  })

  it('a word is at rest for 2.2 seconds', () => {
    expect(selTiming.hold).toBe(2.2)
  })

  it('do not begin while not running, and wait out a whole turn after a pause', () => {
    const { result, rerender } = start(false)
    pass(60_000)
    expect(result.current).toEqual({ index: 0, phase: 'word' })
    rerender({ running: true })
    pass(1000)
    rerender({ running: false })
    pass(60_000)
    rerender({ running: true })
    pass(WORD)
    expect(result.current.phase).toBe('word')
    pass(dur.hero * 1000)
    expect(result.current.phase).toBe('eyes')
  })

  it('paused in the middle of a change, finish it and rest on the next word', () => {
    const { result, rerender } = start()
    pass(WORD + dur.hero * 1000)
    rerender({ running: false })
    pass(60_000)
    expect(result.current).toEqual({ index: 1, phase: 'word' })
  })

  it('leave no timer behind', () => {
    const { unmount } = start()
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('know what follows the last word', () => {
    expect(nextTurn({ index: 3, phase: 'eyes' }, 4)).toEqual({ index: 0, phase: 'word' })
  })
})
