import { describe, expect, it } from 'vitest'
import { COPY } from '@/components/scene/studies/cirebon-kuring-cafe/copy'
import { ENDS, PHONE, STATIONS, STEPS, STOCK, WATCHERS } from '@/components/scene/studies/cirebon-kuring-cafe/layout'
import { LOOP, partsAt, pushed, STILL, visit } from '@/components/scene/studies/cirebon-kuring-cafe/story'

const times = Array.from({ length: Math.round(LOOP * 10) + 1 }, (_, index) => index / 10)
const names = (t: number) => Object.keys(partsAt(t)).sort()
const placeOf = (t: number) => {
  const [, x, y] = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(partsAt(t).ball.transform!)!
  return { x: Number(x), y: Number(y) }
}
const levelOf = (t: number, bar: number) => Number(/scale\(1, ([\d.]+)\)/.exec(partsAt(t)[`bar-${bar}`].transform!)![1])

describe('the story of Cirebon Kuring Cafe', () => {
  it('names the same parts at every moment', () => {
    const still = names(STILL)
    for (const t of [0, 1, 2.5, 4.4, 7.1, 10.3, LOOP - 0.2]) expect(names(t)).toEqual(still)
  })

  it('is the same every time it is asked, and starts over after a round', () => {
    expect(partsAt(6.3)).toEqual(partsAt(6.3))
    expect(partsAt(LOOP)).toEqual(partsAt(0))
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.01).stage.opacity).toBeLessThan(0.05)
  })

  it('writes only opacities from 0 to 1 and lines from hidden to hidden', () => {
    for (const t of times) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= -1 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('shows every change on every screen at the same moment', () => {
    for (const t of times) {
      for (let step = 0; step < STEPS; step += 1) {
        const seen = WATCHERS.map((screen) => partsAt(t)[`pip-${screen}-${step}`].opacity)
        expect(new Set(seen).size).toBe(1)
      }
    }
  })

  it('lights a step only after the order is back in the database from that station', () => {
    STATIONS.forEach((_, station) => {
      const { back } = visit(station)
      expect(partsAt(back - 0.05)[`pip-${PHONE}-${station + 1}`].opacity).toBe(0)
      expect(partsAt(pushed(station + 1) + 0.6)[`pip-${PHONE}-${station + 1}`].opacity).toBe(1)
    })
  })

  it('takes the order to the cashier, the kitchen and the waiter in turn', () => {
    STATIONS.forEach((screen, station) => {
      const { docked } = visit(station)
      const place = placeOf(docked + 0.1)
      expect(place.x).toBeCloseTo(ENDS[screen].x, 0)
      expect(place.y).toBeCloseTo(ENDS[screen].y, 0)
    })
  })

  it('takes the ingredients off the stock only once the waiter has served, and not by a visit', () => {
    const served = visit(STATIONS.length - 1).back
    for (const bar of [0, 1, 2]) {
      expect(levelOf(served, bar)).toBe(1)
      expect(levelOf(STILL, bar)).toBeLessThan(1)
    }
    for (const t of times) expect(Math.hypot(placeOf(t).x - ENDS[STOCK].x, placeOf(t).y - ENDS[STOCK].y)).toBeGreaterThan(20)
  })

  it('stands still on the finished order: every step lit, both checks shown, the ball home', () => {
    const still = partsAt(STILL)
    for (const screen of WATCHERS) for (let step = 0; step < STEPS; step += 1) expect(still[`pip-${screen}-${step}`].opacity).toBe(1)
    expect(still['check-0'].opacity).toBe(1)
    expect(still['check-1'].opacity).toBe(1)
    expect(still.ball.opacity).toBe(1)
    expect(still.stage.opacity).toBe(1)
  })

  it('has each role act only while the order is docked with it', () => {
    const [cashier, kitchen, waiter] = STATIONS.map((_, station) => visit(station))
    expect(partsAt(cashier.docked)['role-0'].dash).toBe(1)
    expect(partsAt(cashier.up)['role-0'].dash).toBe(0)
    expect(partsAt(kitchen.docked)['role-1'].opacity).toBe(0)
    expect(partsAt(kitchen.up)['role-1'].opacity).toBe(1)
    expect(partsAt(waiter.docked)['role-2'].transform).toBe('translate(0px, 0px) rotate(0deg)')
    expect(partsAt((waiter.docked + waiter.up) / 2)['role-2'].transform).not.toBe('translate(0px, 0px) rotate(0deg)')
    expect(partsAt(waiter.up)['role-2'].transform).toBe('translate(0px, 0px) rotate(0deg)')
  })

  it('has its words in both languages', () => {
    expect(COPY.en.roles).toHaveLength(4)
    expect(COPY.id.roles).toHaveLength(4)
    expect(JSON.stringify(COPY)).not.toContain('·')
  })
})
