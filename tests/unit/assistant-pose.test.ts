import { describe, expect, it } from 'vitest'
import { layout } from '@/components/scene/assistant-layout'
import {
  ANSWERED_ROUND,
  API,
  CYCLE,
  GATE,
  NODE,
  STATIONS,
  STILL,
  STOPPED_ROUND,
  TRACK,
  VIEW,
  headingOn,
  pathOf,
  pointOn,
  poseAt,
} from '@/components/scene/assistant-pose'
import { sceneTiming } from '@/lib/motion/tokens'

const stopped = (t: number) => poseAt(ANSWERED_ROUND + t)
const steps = (from: number, to: number, step = 1 / 60) => Array.from({ length: Math.round((to - from) / step) }, (_, n) => from + n * step)

describe('the track', () => {
  it('runs from each stop to the next without a break', () => {
    TRACK.slice(1).forEach((curve, index) => expect(curve[0]).toEqual(TRACK[index][3]))
    expect(pointOn(TRACK[0], 1)).toEqual(NODE.keyword)
    expect(pointOn(TRACK[5], 1)).toEqual(NODE.tray)
  })

  it('never calls at the private API', () => {
    expect(TRACK.some((curve) => curve[0] === STATIONS[API] || curve[3] === STATIONS[API])).toBe(false)
  })

  it('knows which way it runs and how it is drawn', () => {
    expect(headingOn(TRACK[3], 0.5)).toBeCloseTo(90)
    expect(pathOf(TRACK[3])).toBe('M56 188C56 229 56 271 56 312')
    expect(GATE.at.y).toBeGreaterThan(NODE.keyword.y)
    expect(GATE.at.y).toBeLessThan(NODE.guard.y)
  })
})

describe('the story of the assistant', () => {
  it('is the same every time it is asked', () => {
    expect(poseAt(4.2)).toEqual(poseAt(4.2))
    expect(poseAt(4.2 + CYCLE).ball.y).toBeCloseTo(poseAt(4.2).ball.y)
  })

  it('takes turns between a question that gets through and one that is stopped', () => {
    expect(poseAt(1).round).toBe('answered')
    expect(stopped(1).round).toBe('stopped')
    expect(poseAt(CYCLE + 1).round).toBe('answered')
    expect(CYCLE).toBeCloseTo(ANSWERED_ROUND + STOPPED_ROUND)
  })

  it('types the question before the ball is born from it', () => {
    expect(poseAt(0.3).ask.typed).toBe(0)
    expect(poseAt(1.4).ask.typed).toBe(1)
    expect(poseAt(1.4).ball.size).toBe(0)
    expect(poseAt(2.5).ball.size).toBeCloseTo(1)
    expect(poseAt(2.5).ask.size).toBe(0)
  })

  it('clears the question away before the ball comes out of it: first the words, then the bubble, then the ball', () => {
    for (const from of [0, ANSWERED_ROUND]) {
      const change = steps(1.5, 2.1, 1 / 120).map((t) => poseAt(from + t))
      expect(change.map(({ ask }) => ask.words)).toContain(1)
      // Whole while it closes, and never with words on it once it is clearly smaller.
      for (const { ask } of change.filter(({ ask }) => ask.size < 0.85)) expect(ask.words).toBe(0)
      // What is left of the bubble by then lies within the ball.
      for (const { ask } of change.filter(({ ball }) => ball.size > 0.1)) expect([ask.words, ask.size < 0.2]).toEqual([0, true])
      for (const { ask } of change.filter(({ ball }) => ball.size > 0.75)) expect([ask.words, ask.size]).toEqual([0, 0])
    }
    // It has its full size by the time it is on its way.
    expect(poseAt(2.05).ball.size).toBeCloseTo(1, 1)
  })

  it('moves the ball smoothly: it never jumps from one place to another', () => {
    for (const round of [0, ANSWERED_ROUND]) {
      const frames = steps(round + 1.7, round + 7.5).map((t) => poseAt(t).ball)
      frames.slice(1).forEach((ball, n) => expect(Math.hypot(ball.x - frames[n].x, ball.y - frames[n].y)).toBeLessThan(7))
    }
  })

  it('keeps the volume of the ball as it stretches and flattens', () => {
    for (const t of steps(1.7, 9, 0.05)) expect(poseAt(t).ball.across * poseAt(t).ball.along).toBeCloseTo(1)
  })

  it('lights every layer but the private API, in order, and ends in the tray', () => {
    const lit = (t: number) => poseAt(t).lit.map((value) => value > 0.5)
    expect(lit(2)).toEqual([false, false, false, false, false, false, false])
    expect(lit(4.3)).toEqual([true, true, false, false, false, false, false])
    expect(lit(STILL)).toEqual([true, true, true, false, true, true, true])
    const end = poseAt(STILL)
    expect(end.ball).toMatchObject(NODE.tray)
    expect(end.strike).toBe(1)
    expect(end.checks).toEqual({ keyword: 1, guard: 1, output: 1 })
    expect(end.reply.lines).toEqual([1, 1, 1])
    expect(end.gate.open).toBe(1)
    expect(end.lever).toBe(1)
    expect(end.docs).toEqual({ fan: 1, swap: 1, pick: 1, eat: 1 })
  })

  it('follows the ball closely, then draws back to the whole machine', () => {
    const close = poseAt(4.2)
    expect(close.cam.z).toBeGreaterThan(2)
    // The ball stays near the middle of the frame while the camera is close.
    for (const t of steps(2, 8.6, 0.1)) {
      const { cam, ball } = poseAt(t)
      const y = cam.y + ball.y * cam.z
      expect(y).toBeGreaterThan(VIEW.h * 0.2)
      expect(y).toBeLessThan(VIEW.h * 0.8)
    }
    expect(poseAt(STILL).cam).toEqual({ z: 1, x: 0, y: 0 })
    expect(poseAt(STILL).rows.every((row) => row.seen === 1)).toBe(true)
  })

  it('names one layer at a time while the camera is close', () => {
    for (const t of steps(2.6, 8.6, 0.25)) {
      const seen = poseAt(t).captions.filter((caption) => caption.seen > 0.6)
      expect(seen.length).toBeLessThanOrEqual(1)
    }
    expect(poseAt(STILL).captions.every((caption) => caption.seen === 0)).toBe(true)
  })

  it('stops the second question at the gate, which never opens', () => {
    for (const t of steps(0, STOPPED_ROUND, 0.05)) {
      const pose = stopped(t)
      expect(pose.gate.open).toBe(0)
      expect(pose.ball.y).toBeLessThan(GATE.at.y)
      expect(pose.lit.slice(1).every((value) => value === 0)).toBe(true)
      expect(pose.reply.size).toBe(0)
    }
  })

  it('bounces the stopped ball lower each time and stamps the round', () => {
    const heights = steps(3.3, 4.4, 1 / 120).map((t) => stopped(t).ball.y)
    const rest = heights[heights.length - 1]
    const peaks = heights.filter((y, n) => n > 0 && n < heights.length - 1 && y < heights[n - 1] && y <= heights[n + 1]).map((y) => rest - y)
    expect(peaks.length).toBe(3)
    expect(peaks[0]).toBeGreaterThan(peaks[1])
    expect(peaks[1]).toBeGreaterThan(peaks[2])
    expect(stopped(3.36).gate.shake).not.toBe(0)
    expect(stopped(3.36).ball.wide).toBeGreaterThan(1)
    expect(stopped(5).ball.lid).toBeLessThan(1)
    expect(stopped(5).stamp.seen).toBe(1)
    expect(stopped(STOPPED_ROUND - sceneTiming.recede - 0.2).stamp).toMatchObject({ seen: 1, far: 0 })
    expect(poseAt(STILL).stamp.seen).toBe(0)
  })

  it('comes up at the start of a round and goes at its end', () => {
    expect(poseAt(0).stage).toBe(0)
    expect(poseAt(3).stage).toBe(1)
    expect(poseAt(ANSWERED_ROUND - 0.06).stage).toBeLessThan(0.05)
    expect(stopped(STOPPED_ROUND - 0.06).stage).toBeLessThan(0.05)
  })

  it('is never quite still, and never moves far', () => {
    const a = poseAt(STILL).idle
    const b = poseAt(STILL + 0.4).idle
    expect(a.ball).not.toBe(b.ball)
    for (const t of steps(0, 6, 0.1)) for (const value of Object.values(poseAt(t).idle)) expect(Math.abs(value)).toBeLessThanOrEqual(3)
  })
})

describe('what is written on the parts', () => {
  it('gives the still frame the whole machine and the answer', () => {
    const { parts, typed } = layout(poseAt(STILL))
    expect(parts.stage.opacity).toBe(1)
    expect(parts.world.transform).toBe('translate(0px, 0px) scale(1)')
    expect(parts.reply.opacity).toBe(1)
    expect(parts.stamp.opacity).toBe(0)
    expect(parts['ask-answered'].opacity).toBe(0)
    expect(parts['lit-3'].opacity).toBe(0)
    expect(parts['lit-6'].opacity).toBe(1)
    expect(parts['trail-5'].dash).toBe(0)
    expect(parts['row-3'].opacity).toBeLessThan(parts['row-2'].opacity!)
    expect(typed).toEqual({ answered: 1, stopped: 0, caret: false })
  })

  it('shows only the question of the round that is playing', () => {
    expect(layout(poseAt(1)).parts['ask-answered'].opacity).toBe(1)
    expect(layout(poseAt(1)).parts['ask-stopped'].opacity).toBe(0)
    const later = layout(stopped(1))
    expect(later.parts['ask-stopped'].opacity).toBe(1)
    expect(later.parts['ask-answered'].opacity).toBe(0)
    expect(later.typed.stopped).toBeGreaterThan(0)
  })

  it('writes only transforms, opacities and dashes, and no number that is not one', () => {
    for (const t of steps(0, CYCLE, 0.13)) {
      for (const part of Object.values(layout(poseAt(t)).parts)) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity).toBeGreaterThanOrEqual(0)
        if (part.opacity !== undefined) expect(part.opacity).toBeLessThanOrEqual(1)
      }
    }
  })

  it('lays the stamp over the stopped round and swings the gate open in the other', () => {
    expect(layout(stopped(5)).parts.stamp.opacity).toBe(1)
    expect(layout(poseAt(2)).parts.gate.transform).toContain('rotate(0deg)')
    expect(layout(poseAt(STILL)).parts.gate.transform).toContain('rotate(-80deg)')
  })
})
