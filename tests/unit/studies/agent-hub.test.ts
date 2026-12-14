import { describe, expect, it } from 'vitest'
import { COMMAND, STAGES } from '@/components/scene/studies/agent-hub/copy'
import { arrives, GATE_TIMES, LOOP, partsAt, STATIONS, STILL } from '@/components/scene/studies/agent-hub/story'

const steps = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step)
const xOf = (transform: string | undefined) => Number(/translate\((-?[\d.]+)px/.exec(transform ?? '')![1])

describe('the story of agent-hub', () => {
  it('names the same parts at every moment', () => {
    const names = Object.keys(partsAt(STILL)).sort()
    for (const t of [0, 1.1, 3.3, 4.6, 7.2, 10.6, LOOP - 0.1]) expect(Object.keys(partsAt(t)).sort()).toEqual(names)
  })

  it('is the same every time it is asked, and starts over after a loop', () => {
    expect(partsAt(5.2)).toEqual(partsAt(5.2))
    expect(partsAt(LOOP)).toEqual(partsAt(0))
    expect(partsAt(LOOP + 3.3)).toEqual(partsAt(3.3))
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.06).stage.opacity).toBeLessThan(0.05)
  })

  it('keeps every opacity and every line between nothing and whole', () => {
    for (const t of steps(0, LOOP, 0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('types the command first, and only then does a run start', () => {
    expect(COMMAND).toBe('agent run "<prompt>"')
    expect(partsAt(0.6)['prompt-text'].text!.length).toBeLessThan(COMMAND.length)
    expect(partsAt(1.6)['prompt-text'].text).toBe(COMMAND)
    expect(partsAt(1.2).ball.opacity).toBe(0)
    expect(partsAt(STILL)['prompt-text'].text).toBe(COMMAND)
  })

  it('goes through the eight stages in order, each lit only once the run has reached it', () => {
    expect(STAGES.en).toHaveLength(8)
    expect(STATIONS).toHaveLength(8)
    for (let k = 0; k < 8; k += 1) {
      expect(partsAt(arrives(k) - 0.05)[`lit-${k}`].opacity).toBe(0)
      expect(partsAt(arrives(k) + 0.4)[`lit-${k}`].opacity).toBe(1)
      if (k > 0) expect(arrives(k)).toBeGreaterThan(arrives(k - 1))
    }
  })

  it('waits at the gate until a person resumes it', () => {
    const { stops, resumed, opens } = GATE_TIMES
    const waiting = partsAt((stops + resumed) / 2)
    expect(waiting.waiting.opacity).toBe(1)
    expect(xOf(waiting.ball.transform)).toBeLessThan(STATIONS[2].x)
    expect(xOf(partsAt(resumed - 0.05).ball.transform)).toBe(xOf(waiting.ball.transform))
    expect(partsAt(resumed - 0.6).resume.opacity).toBe(1)
    expect(resumed).toBeLessThan(opens)
    expect(partsAt(arrives(2) + 0.4).waiting.opacity).toBe(0)
  })

  it('keeps the second run in the queue behind the lock until the first ends in a pull request', () => {
    expect(partsAt(arrives(4)).lock.opacity).toBe(1)
    const queued = (t: number) => xOf(partsAt(t).queued.transform)
    expect(queued(arrives(6))).toBe(queued(arrives(3)))
    expect(queued(STILL)).toBeGreaterThan(queued(arrives(3)))
    expect(partsAt(arrives(7) - 0.05)['trail-back'].dash).toBe(1)
    expect(partsAt(STILL)['trail-back'].dash).toBe(0)
    expect(partsAt(STILL).lock.opacity).toBe(0)
    expect(partsAt(STILL)['caption-7'].opacity).toBe(1)
  })
})
