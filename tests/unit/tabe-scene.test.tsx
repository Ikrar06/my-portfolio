// @vitest-environment jsdom
import { NextIntlClientProvider } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CODE, COPY, SHOTS } from '@/components/scene/tabe-copy'
import { TabeScene } from '@/components/scene/tabe-scene'
import { done, forwarded, handed, INPUTS, partsAt, read, ROUND, SENT, STEPS, STILL } from '@/components/scene/tabe-story'
import en from '@/messages/en.json'
import id from '@/messages/id.json'

const steps = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step)
const names = (t: number) => Object.keys(partsAt(t)).sort()
const shown = (t: number, name: string) => (partsAt(t)[name].opacity ?? 0) > 0.5

describe('the story of Tabe Lontara', () => {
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

  it('gives the tracking number once the complaint is sent, and not before', () => {
    expect(shown(SENT - 0.05, 'code')).toBe(false)
    expect(shown(SENT + 0.4, 'code')).toBe(true)
    // Everything the citizen gave has left the phone by then, and none of it has reached the agent.
    for (let input = 0; input < INPUTS.length; input += 1) expect(read(input).leaves).toBeGreaterThan(SENT)
  })

  it('does the agent\'s steps in order, only after all three things have reached it, and hands the case on only once they are done', () => {
    const last = Math.max(...INPUTS.map((_, input) => read(input).arrives))
    for (let step = 0; step < STEPS; step += 1) {
      expect(done(step)).toBeGreaterThan(last)
      expect(shown(done(step) - 0.05, `step-${step}`)).toBe(false)
      expect(shown(done(step) + 0.3, `step-${step}`)).toBe(true)
      if (step > 0) expect(done(step)).toBeGreaterThan(done(step - 1))
    }
    expect(handed.leaves).toBeGreaterThan(done(STEPS - 1))
  })

  it('has the officer check it before it is forwarded, and lights the draft only when it arrives', () => {
    expect(handed.checked).toBeGreaterThan(handed.arrives)
    expect(forwarded.leaves).toBeGreaterThan(handed.checked)
    expect(shown(handed.checked - 0.05, 'check')).toBe(false)
    expect(shown(forwarded.arrives - 0.05, 'draft-lit')).toBe(false)
    expect(shown(forwarded.arrives + 0.3, 'draft-lit')).toBe(true)
  })

  it('stands still on the two real screens, with the drawing gone', () => {
    const still = partsAt(STILL)
    expect(still.diagram.opacity).toBe(0)
    expect(still['shot-0'].opacity).toBe(1)
    expect(still['shot-1'].opacity).toBe(1)
  })
})

describe('the words of the scene', () => {
  it('says the same things in both languages', () => {
    for (const copy of [COPY.en, COPY.id]) {
      expect(copy.steps).toHaveLength(STEPS)
      expect(copy.shots).toHaveLength(SHOTS.length)
    }
    expect(COPY.id.steps).toEqual(['Kategori', 'Kelurahan', 'Gabung', 'Urgensi'])
    expect(CODE).toMatch(/^TL-\d{4}$/)
  })

  for (const [locale, messages] of [['en', en], ['id', id]] as const) {
    it(`is drawn whole in ${locale} before any script runs, and tells a screen reader only about the two screens`, () => {
      const html = renderToStaticMarkup(
        <NextIntlClientProvider locale={locale} messages={messages}>
          <TabeScene name="Tabe Lontara" />
        </NextIntlClientProvider>,
      )
      expect(html).toContain('data-part=')
      expect(html).not.toMatch(/NaN|undefined|Infinity/)
      expect(html.match(/<img /g)).toHaveLength(2)
      for (const alt of COPY[locale].shots) expect(html).toContain(`alt="${alt.replace(/'/g, '&#x27;')}"`)
      expect(html).toContain('aria-hidden="true" class="scene-diagram"')
    })
  }
})
