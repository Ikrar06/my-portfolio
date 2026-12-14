import { describe, expect, it } from 'vitest'
import { AGENTS, CAR, HALF, offRoad, RAYS } from '@/components/scene/studies/self-driving-car-rl/layout'
import { carAt, LOOP, partsAt, RUNS, STILL } from '@/components/scene/studies/self-driving-car-rl/story'

const steps = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step)
const names = (t: number) => Object.keys(partsAt(t)).sort()
/** How much of each action is lit: none while unseen, else how far it has grown from 0.4 of its cell to the whole. */
const lit = (t: number, agent: number) =>
  Array.from({ length: 9 }, (_, cell) => {
    const { opacity, transform } = partsAt(t)[`act-${agent}-${cell}`]
    return opacity ? (Number(/scale\(([\d.]+)\)/.exec(transform ?? '')?.[1]) - 0.4) / 0.6 : 0
  })

describe('the self-driving scene', () => {
  it('names the same parts at every moment', () => {
    const still = names(STILL)
    for (const t of steps(0, LOOP, 0.5)) expect(names(t)).toEqual(still)
  })

  it('is the same moment however often it is asked for', () => {
    for (const t of [0, 1.3, 3.7, STILL, LOOP - 0.2]) expect(partsAt(t)).toEqual(partsAt(t))
  })

  it('loops: the end of a round is its start, and both are empty', () => {
    expect(partsAt(LOOP)).toEqual(partsAt(0))
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.01).stage.opacity).toBeLessThan(0.05)
  })

  it('keeps every opacity and every drawn share between 0 and 1, and writes no NaN', () => {
    for (const t of steps(0, LOOP, 0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('draws the track before any car is on it', () => {
    const early = partsAt(1)
    expect(early['polygon-0'].dash).toBeLessThan(1)
    AGENTS.forEach((_, agent) => expect(early[`car-${agent}`].opacity).toBe(0))
    AGENTS.forEach((_, agent) => expect(partsAt(STILL)[`car-${agent}`].opacity).toBe(1))
  })

  it('runs each car into the wall it was sensing on its first try, and keeps it on the road on its lap', () => {
    RUNS.forEach((run, agent) => {
      // The ray straight ahead reads almost nothing as it hits.
      const ahead = partsAt(run.crash)[`ray-${agent}-${RAYS.indexOf(0)}`].dash!
      expect(ahead).toBeGreaterThan(0.85)
      const before = partsAt(run.ep1 + 0.2)[`ray-${agent}-${RAYS.indexOf(0)}`].dash!
      expect(before).toBeLessThan(ahead)
      for (const t of steps(run.ep2, run.lapEnd, 0.05)) expect(offRoad(carAt(agent, t))).toBeLessThan(HALF - CAR.h / 2)
    })
  })

  it('reads the sensors into the gauges below: every gauge shows what its ray reads', () => {
    for (const t of steps(2.5, LOOP - 1, 0.37)) {
      const parts = partsAt(t)
      AGENTS.forEach((_, agent) => RAYS.forEach((__, ray) => expect(parts[`bar-${agent}-${ray}`].dash).toBe(parts[`ray-${agent}-${ray}`].dash)))
    }
  })

  it('picks one of the nine actions while a car drives, and none while it waits', () => {
    RUNS.forEach((run, agent) => {
      expect(lit(run.ep1 - 0.1, agent).every((value) => value === 0)).toBe(true)
      for (const t of steps(run.ep2 + 0.2, run.lapEnd - 0.05, 0.13)) {
        const cells = lit(t, agent)
        // The light passes from one action to the next, never more of it than one whole action.
        expect(cells.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 2)
        expect(cells.filter((value) => value > 0).length).toBeLessThanOrEqual(2)
      }
    })
  })

  it('lights an agent only once its lap is done', () => {
    RUNS.forEach((run, agent) => {
      expect(partsAt(run.lapEnd - 0.05)[`label-lit-${agent}`].opacity).toBe(0)
      expect(partsAt(run.lapEnd + 0.5)[`label-lit-${agent}`].opacity).toBe(1)
      expect(partsAt(STILL)[`label-lit-${agent}`].opacity).toBe(1)
    })
  })
})
