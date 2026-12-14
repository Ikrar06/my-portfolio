import { describe, expect, it } from 'vitest'
import { COPY, WORDS } from '@/components/scene/studies/chatbot-pustu/copy'
import { arrives, byLength, CURRENT, FIELDS, NEXT, partsAt, ROUND, STAGES, STILL } from '@/components/scene/studies/chatbot-pustu/story'

const steps = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step)
const names = (t: number) => Object.keys(partsAt(t)).sort()
const lit = (t: number, name: string) => (partsAt(t)[name].opacity ?? 0) > 0.5
const xOf = (transform: string) => Number(/translate\(([-\d.]+)px/.exec(transform)![1])

describe('the story of Chatbot PUSTU', () => {
  it('names the same parts at every moment of the round', () => {
    const still = names(STILL)
    for (const t of steps(0, ROUND, 0.37)) expect(names(t)).toEqual(still)
  })

  it('is the same every time it is asked, and starts over after a round', () => {
    expect(partsAt(4.2)).toEqual(partsAt(4.2))
    expect(partsAt(ROUND)).toEqual(partsAt(0))
    expect(partsAt(ROUND + 4.2)).toEqual(partsAt(4.2))
  })

  it('keeps every opacity and every line within bounds, and is faded out at the seam', () => {
    for (const t of steps(0, ROUND, 0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(ROUND - 0.01).stage.opacity).toBeLessThan(0.05)
  })

  it('shows only words from the study: the message it quotes and the four fields it says that message fills', () => {
    expect(WORDS.join(' ')).toBe('sakit kepala parah sudah 3 hari di bagian kanan')
    expect(COPY.en.fields).toEqual(['symptom', 'duration', 'location', 'severity'])
    expect(COPY.id.fields).toEqual(['gejala', 'durasi', 'lokasi', 'tingkat keparahan'])
    expect(FIELDS).toHaveLength(WORDS.length)
    expect(STAGES).toBe(14)
  })

  it('tags a word only after the message is written, and sends it only after it is tagged', () => {
    for (let word = 0; word < WORDS.length; word += 1) {
      expect(lit(1, `tag-${word}`)).toBe(false)
      expect(lit(1, `word-${word}`)).toBe(false)
    }
    expect(lit(2.8, 'word-3')).toBe(true)
    expect(lit(2.8, 'tag-0')).toBe(false)
    for (let word = 0; word < WORDS.length; word += 1) {
      expect(partsAt(STILL)[`tag-${word}`].opacity).toBe(1)
      expect(partsAt(4.4)[`ball-${word}`].opacity).toBe(0)
    }
  })

  it('fills each field and its stage only once its word arrives, all four within one breath', () => {
    for (let word = 0; word < WORDS.length; word += 1) {
      const field = FIELDS[word]
      expect(lit(arrives(word) - 0.05, `filled-${field}`)).toBe(false)
      expect(lit(arrives(word) + 0.3, `filled-${field}`)).toBe(true)
      expect(lit(arrives(word) - 0.05, `stage-lit-${CURRENT + field}`)).toBe(false)
      expect(lit(arrives(word) + 0.3, `stage-lit-${CURRENT + field}`)).toBe(true)
    }
    const times = WORDS.map((_, word) => arrives(word))
    expect(Math.max(...times) - Math.min(...times)).toBeLessThan(0.6)
  })

  it('moves the interview on past the four stages it filled, and not before they are filled', () => {
    const last = Math.max(...WORDS.map((_, word) => arrives(word)))
    const pointer = (t: number) => xOf(partsAt(t).pointer.transform!)
    expect(pointer(last)).toBe(pointer(0.9))
    expect(pointer(STILL)).toBeGreaterThan(pointer(last))
    expect(NEXT - CURRENT).toBe(FIELDS.length)
    for (let stage = NEXT; stage < STAGES; stage += 1) expect(lit(STILL, `stage-lit-${stage}`)).toBe(false)
  })
})

describe('the way a part of the message travels', () => {
  it('walks each track by its length, so the ball stays at the head of its trail', () => {
    for (let word = 0; word < WORDS.length; word += 1) {
      expect(byLength(word, 0)).toBe(0)
      expect(byLength(word, 1)).toBeCloseTo(1, 3)
      for (const share of [0.2, 0.5, 0.8]) expect(byLength(word, share)).toBeGreaterThan(byLength(word, share - 0.1))
    }
  })
})
