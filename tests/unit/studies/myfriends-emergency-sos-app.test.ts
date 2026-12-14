import { describe, expect, it } from 'vitest'
import { CELLS, COLUMNS, REACHES, ROWS, THRESHOLD } from '@/components/scene/studies/myfriends-emergency-sos-app/layout'
import { CANCEL, CROSS, LOOP, partsAt, STILL, TRY_PEAK, litAt, wokeAt } from '@/components/scene/studies/myfriends-emergency-sos-app/story'

const steps = (to: number, step: number) => Array.from({ length: Math.round(to / step) + 1 }, (_, index) => index * step)
const SAMPLES = steps(LOOP, 0.1)
const names = (t: number) => Object.keys(partsAt(t)).sort()

describe('the MyFriends scene', () => {
  it('names the same parts at every moment', () => {
    const still = names(STILL)
    for (const t of SAMPLES) expect(names(t)).toEqual(still)
  })

  it('is the same moment every time it is asked', () => {
    for (const t of [0, 1.3, STILL, CANCEL + 0.2, LOOP - 0.1]) expect(partsAt(t)).toEqual(partsAt(t))
  })

  it('comes back round to where it started', () => {
    expect(partsAt(LOOP)).toEqual(partsAt(0))
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.01).stage.opacity).toBeLessThan(0.05)
  })

  it('keeps every opacity and every line within what can be drawn', () => {
    for (const t of SAMPLES) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('sends nothing on a slide let go short of the threshold, and sends once it is past', () => {
    expect(TRY_PEAK).toBeLessThan(THRESHOLD)
    for (const t of SAMPLES.filter((t) => t < CROSS)) {
      for (const layer of ROWS.keys()) expect(partsAt(t)[`ball-${layer}`].opacity).toBe(0)
      expect(partsAt(t)['mark-lit'].opacity).toBe(0)
    }
    expect(partsAt(STILL)['mark-lit'].opacity).toBe(1)
  })

  it('reaches each phone state only through the layers the study tested it with', () => {
    expect(CELLS.map(([layer, column]) => `${layer}-${column}`).sort()).toEqual(['0-0', '1-2', '2-0', '2-1', '2-2'])
    const parts = partsAt(STILL)
    expect(parts['cell-0-1']).toBeUndefined()
    expect(parts['cell-1-1']).toBeUndefined()
    // The scheduled alarms reach every state.
    expect(REACHES[2]).toHaveLength(COLUMNS.length)
  })

  it('wakes a phone only after a layer has reached it, and has them all ringing in the still', () => {
    for (const column of COLUMNS.keys()) {
      const first = Math.min(...CELLS.filter(([, c]) => c === column).map(([layer]) => litAt(layer, column)))
      expect(wokeAt(column)).toBeGreaterThan(first)
      expect(partsAt(wokeAt(column) - 0.05)[`phone-lit-${column}`].opacity).toBe(0)
      expect(partsAt(STILL)[`phone-lit-${column}`].opacity).toBe(1)
      expect(partsAt(STILL)[`ring-${column}`].opacity).toBeGreaterThan(0.5)
    }
  })

  it('tears all three layers down at once when the alert is cancelled', () => {
    const before = partsAt(CANCEL - 0.05)
    const after = partsAt(CANCEL + 0.8)
    for (const layer of ROWS.keys()) {
      expect(before[`lane-${layer}`].dash).toBe(0)
      expect(after[`lane-${layer}`].dash).toBe(1)
    }
    for (const column of COLUMNS.keys()) {
      expect(after[`phone-lit-${column}`].opacity).toBe(0)
      expect(after[`ring-${column}`].opacity).toBe(0)
    }
    expect(partsAt(CANCEL + 0.6).cancel.opacity).toBe(1)
  })
})
