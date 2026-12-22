// @vitest-environment jsdom
import { NextIntlClientProvider } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CODE, COPY, SHOTS } from '@/components/scene/tabe-copy'
import { AGENT, FLOOR, FORM, LAYERS, PHONE, SCREEN } from '@/components/scene/tabe-street'
import { TabeScene } from '@/components/scene/tabe-scene'
import { camAt, done, forwarded, FRAME, handed, LOOK, partsAt, reported, ROUND, SENT, SPAN, STEPS, STILL, travelAt } from '@/components/scene/tabe-story'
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

  it('keeps every opacity and every line within bounds', () => {
    for (const t of steps(0, ROUND, 0.1)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
      }
    }
  })

  it('begins and ends on the two real screens, so a round runs into the next with nothing in between', () => {
    expect(STILL).toBe(0)
    for (const t of [0, LOOK.first - 0.05, ROUND - LOOK.last + 0.05, ROUND - 0.001]) {
      const parts = partsAt(t)
      expect([parts.stage.opacity, parts.diagram.opacity, parts['shot-0'].opacity, parts['shot-1'].opacity], `at ${t}`).toEqual([1, 0, 1, 1])
      expect(parts.phones.transform, `at ${t}`).toBe('translate(0%, 0%)')
    }
  })

  it('gives the two real screens a third of every round to themselves, and has one of them in the frame for half of it', () => {
    const every = steps(0, ROUND, 0.05)
    const alone = every.filter((t) => partsAt(t).diagram.opacity === 0)
    expect(alone.length / every.length).toBeGreaterThanOrEqual(1 / 3)
    const seen = every.filter((t) => Math.abs(Number(/translate\((-?[\d.]+)%/.exec(partsAt(t).phones.transform!)![1])) < 60)
    expect(seen.length / every.length).toBeGreaterThanOrEqual(0.5)
  })

  it('leaves one screen standing as the phone the complaint is spoken into, and sends the other on ahead without ever showing one through the other', () => {
    const spoken = partsAt(SENT - 0.2)
    expect([spoken['shot-0'].opacity, spoken['shot-1'].opacity, spoken.diagram.opacity, spoken.bubble.opacity]).toEqual([1, 0, 1, 1])
    // It stands straight, and smaller.
    expect(spoken['shot-0'].transform).toMatch(new RegExp(`rotate\\(0deg\\) scale\\(${PHONE.small}, ${PHONE.small}\\)$`))
    expect(partsAt(LOOK.first + 0.3).bubble.opacity).toBe(0)
    for (const t of steps(0, ROUND, 0.02)) {
      const { 'shot-0': behind, 'shot-1': front } = partsAt(t)
      expect([0, 1], `at ${t}`).toContain(front.opacity)
      expect(behind.opacity, `at ${t}`).toBe(1)
    }
  })

  it('never lies over the form at its full size, nor its tick over what is written there', () => {
    const at = (name: string, t: number) => /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(partsAt(t)[name].transform!)!.slice(1).map(Number)
    for (const t of steps(forwarded.leaves, reported.leaves, 0.01)) {
      const { opacity, transform } = partsAt(t).bubble
      const across = Number(/scale\((-?[\d.]+)/.exec(transform!)![1])
      const inside = at('bubble', t)[0] + 46 * across - (FORM.x - FORM.w / 2)
      if (opacity) expect(inside > FORM.w / 2 ? across : 0, `at ${t}`).toBeLessThan(0.8)
    }
    expect(partsAt(forwarded.arrives + 0.05).bubble.opacity).toBe(0)
    expect(at('status', reported.leaves)[1]).toBeLessThan(FORM.y - FORM.h / 2 - 12)
  })

  it("fades the agent's name before the edge of the frame would cut it", () => {
    expect(partsAt(done(1))['name-agent'].opacity).toBe(1)
    expect(partsAt(handed.checked)['name-agent'].opacity).toBe(0)
  })

  it('keeps the complaint clear of what is over it, however high it hops', () => {
    const TOP = 74 // From its foot to the top of its badges.
    for (const t of steps(SENT, forwarded.arrives, 0.02)) {
      const [, x, y, tall] = /translate\((-?[\d.]+)px, (-?[\d.]+)px\).*scale\(-?[\d.]+, (-?[\d.]+)\)/.exec(partsAt(t).bubble.transform!)!.map(Number)
      const top = y - TOP * tall
      expect(y, `at ${t}`).toBeLessThanOrEqual(FLOOR)
      if (Math.abs(x - SCREEN.x) < SCREEN.w / 2 + 40) expect(top, `at ${t}`).toBeGreaterThan(SCREEN.y + SCREEN.h / 2)
      expect(top, `at ${t}`).toBeGreaterThan(AGENT.rest + AGENT.h / 2 + AGENT.stamp)
    }
  })

  it('follows the one complaint with the camera: it never turns back, never jumps, and never loses it', () => {
    let before = 0
    for (const t of steps(0, ROUND, 0.02)) {
      const cam = camAt(t)
      expect(cam, `at ${t}`).toBeGreaterThanOrEqual(before - 0.001)
      expect(cam - before, `at ${t}`).toBeLessThan(12)
      before = cam
      const { x, seen } = travelAt(t)
      if (seen) {
        expect(x - cam, `at ${t}`).toBeGreaterThan(30)
        expect(x - cam, `at ${t}`).toBeLessThan(FRAME.w - 30)
      }
    }
    expect([camAt(0), camAt(ROUND - 0.001)]).toEqual([0, SPAN])
  })

  it('passes in layers, the further the slower, and each has come round to its own beginning at the end of the street', () => {
    expect(LAYERS.sky.pace).toBeLessThan(LAYERS.houses.pace)
    expect(LAYERS.houses.pace).toBeLessThan(1)
    for (const { pace, repeats, copies } of Object.values(LAYERS)) {
      expect((SPAN * pace) / repeats).toBeCloseTo(Math.round((SPAN * pace) / repeats), 6)
      // Enough copies of it to fill the frame wherever the camera is.
      expect(repeats * copies).toBeGreaterThanOrEqual(SPAN * pace + FRAME.w)
    }
    const moved = (name: string) => Number(/translate\((-?[\d.]+)px/.exec(partsAt(6)[name].transform!)![1])
    expect(moved('sky') / moved('world')).toBeCloseTo(LAYERS.sky.pace, 2)
    expect(moved('houses') / moved('world')).toBeCloseTo(LAYERS.houses.pace, 2)
  })

  it('gives the tracking number once the complaint is sent, which is before it leaves the phone', () => {
    expect(shown(SENT - 0.05, 'code')).toBe(false)
    expect(shown(SENT + 0.4, 'code')).toBe(true)
    expect(camAt(SENT - 0.4)).toBe(0)
  })

  it('has the agent do its steps in order, each leaving its own mark on the complaint, and hands it on only once they are done', () => {
    for (let step = 0; step < STEPS; step += 1) {
      expect(done(step)).toBeGreaterThan(SENT)
      for (const mark of [`lit-step-${step}`, `mark-${step}`]) {
        expect(shown(done(step) - 0.05, mark), mark).toBe(false)
        expect(shown(done(step) + 0.35, mark), mark).toBe(true)
      }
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

  it('brings word back to the phone only after the draft is saved', () => {
    expect(reported.leaves).toBeGreaterThan(forwarded.arrives)
    expect(shown(reported.leaves - 0.3, 'status')).toBe(false)
    expect(shown((reported.leaves + reported.arrives) / 2, 'status')).toBe(true)
    expect(shown(reported.arrives + 0.2, 'status')).toBe(false)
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
      // The complaint walks in front of the phones, in a drawing of its own that is hidden as well.
      expect(html.match(/<svg/g)).toHaveLength(html.match(/<div aria-hidden="true"/g)!.length)
    })
  }
})
