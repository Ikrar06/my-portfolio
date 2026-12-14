import { describe, expect, it } from 'vitest'
import { ABSA_COPY, ENTITIES, HEADLINE } from '@/components/scene/studies/absa-financial-news/copy'
import { BINS, LOOP, partsAt, pass, PASSES, STILL } from '@/components/scene/studies/absa-financial-news/story'

const every = (step: number) => Array.from({ length: Math.round(LOOP / step) + 1 }, (_, index) => Math.min(LOOP, index * step))
const placeOf = (transform: string | undefined) => {
  const [, x, y] = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(transform ?? '') ?? []
  return { x: Number(x), y: Number(y) }
}

describe('the story of the financial news scene', () => {
  it('names the same parts at every moment', () => {
    const names = Object.keys(partsAt(STILL)).sort()
    for (const t of [0, 1.1, 3.3, 5.9, 8.2, LOOP - 0.2]) expect(Object.keys(partsAt(t)).sort()).toEqual(names)
  })

  it('is the same every time it is asked, and comes back to where it started', () => {
    expect(partsAt(4.4)).toEqual(partsAt(4.4))
    expect(partsAt(LOOP)).toEqual(partsAt(0))
    expect(partsAt(2.2 + LOOP)).toEqual(partsAt(2.2))
    // The round opens and closes on an empty card, so the return is never seen as a jump.
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.01).stage.opacity).toBeLessThan(0.05)
  })

  it('keeps every opacity and every line within its range over the whole round', () => {
    for (const t of every(0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('reads the one headline twice, once for each entity, and sends Gold to positive and Silver to negative', () => {
    expect(HEADLINE.lines.join(' ')).toBe('Gold shines on seasonal demand; Silver dull')
    expect(ENTITIES).toEqual(['Gold', 'Silver'])
    expect(PASSES.map(({ sentiment }) => ABSA_COPY.en.classes[sentiment])).toEqual(['positive', 'negative'])
    expect(PASSES.map(({ sentiment }) => ABSA_COPY.id.classes[sentiment])).toEqual(['positif', 'negatif'])
    // At rest each ball lies in its own bin.
    PASSES.forEach(({ sentiment }, index) => expect(placeOf(partsAt(STILL)[`ball-${index}`].transform).x).toBe(BINS[sentiment].x))
    // Silver is only read once Gold has landed.
    expect(pass(1).born).toBeGreaterThan(pass(0).lands)
  })

  it('lights a bin only once its ball has landed, and never the neutral one', () => {
    PASSES.forEach(({ sentiment }, index) => {
      const { lands } = pass(index)
      expect(partsAt(lands - 0.05)[`bin-lit-${sentiment}`].opacity).toBe(0)
      expect(partsAt(lands - 0.05)[`entity-${index}`].opacity).toBe(0)
      expect(partsAt(lands + 0.6)[`bin-lit-${sentiment}`].opacity).toBe(1)
      expect(partsAt(STILL)[`entity-${index}`].opacity).toBe(1)
    })
    for (const t of every(0.1)) expect(partsAt(t)['bin-lit-1'].opacity).toBe(0)
  })

  it('lights the layers of the model only while a ball is inside it', () => {
    const { enters, exits } = pass(0)
    expect(partsAt(enters - 0.05)['layer-0'].opacity).toBe(0)
    expect(partsAt((enters + exits) / 2)['layer-0'].opacity).toBe(1)
    expect(partsAt(STILL)['layer-0'].opacity).toBe(0)
    // The input pairs the entity with the sentence: the slot shows the entity of the pass under way.
    expect(partsAt(enters)['slot-0'].opacity).toBe(1)
    expect(partsAt(enters)['slot-1'].opacity).toBe(0)
    expect(partsAt(pass(1).enters)['slot-1'].opacity).toBe(1)
    expect(partsAt(pass(1).enters)['slot-0'].opacity).toBe(0)
  })
})
