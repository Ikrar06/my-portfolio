// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { selTiming } from '@/lib/motion/tokens'
import { arrival, nextTurn, useWordCycle } from '@/lib/motion/use-word-cycle'

const OPENING = (arrival('eyes', true) + selTiming.eyesHold) * 1000
const EYES = (arrival('eyes', false) + selTiming.eyesHold) * 1000
const WORD = (arrival('word', false) + selTiming.hold) * 1000
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('the turns of the eyes and the words', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  const start = (running = true) => renderHook(({ running }) => useWordCycle(4, running), { initialProps: { running } })

  it('begin with the eyes, then go word, eyes, next word, and round again', () => {
    const { result } = start()
    expect(result.current).toEqual({ index: 0, phase: 'eyes', opening: true })
    pass(OPENING)
    for (const index of [0, 1, 2, 3, 0]) {
      expect(result.current).toEqual({ index, phase: 'word', opening: false })
      pass(WORD - 1)
      expect(result.current.phase).toBe('word')
      pass(1)
      expect(result.current).toEqual({ index: (index + 1) % 4, phase: 'eyes', opening: false })
      pass(EYES)
    }
  })

  it('give the eyes two seconds and a word 2.2', () => {
    expect([selTiming.eyesHold, selTiming.hold]).toEqual([2, 2.2])
  })

  it('do not begin while not running, stop in whichever phase they are, and then wait out a whole turn', () => {
    const { result, rerender } = start(false)
    pass(60_000)
    expect(result.current.phase).toBe('eyes')
    rerender({ running: true })
    pass(OPENING + 1000)
    rerender({ running: false })
    pass(60_000)
    expect(result.current).toEqual({ index: 0, phase: 'word', opening: false })
    rerender({ running: true })
    pass(WORD - 1)
    expect(result.current.phase).toBe('word')
    pass(1)
    expect(result.current.phase).toBe('eyes')
  })

  it('leave no timer behind', () => {
    const { unmount } = start()
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('know what follows the last word', () => {
    expect(nextTurn({ index: 3, phase: 'word' }, 4)).toEqual({ index: 0, phase: 'eyes' })
  })
})
