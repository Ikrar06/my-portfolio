import { describe, expect, it } from 'vitest'
import { activityStory } from '@/components/scene/activity-story'
import { crowdStory, LANDINGS, LEAD, ROUND as CROWD_ROUND, STILL as CROWD_STILL } from '@/components/scene/crowd-story'
import { growthStory, ROUND, STILL as GROWTH_STILL } from '@/components/scene/growth-story'
import { skillsStory } from '@/components/scene/skills-story'
import { DOT, PERCHES, STAGE } from '@/data/crowd'
import { FLIES, LANDS, letterStory, planeAt, PRESSED, ROUND as LETTER_ROUND, SHEET, STILL as LETTER_STILL } from '@/components/scene/letter-story'
import { BUBBLE, BUBBLE_AT, BUTTON_AT, LANDING, LAYOUTS } from '@/lib/scene/flight'
import { getAbout } from '@/data/about'

const AT_REST = 'translate(0px, 0px) scale(1, 1)'

describe('how the skills arrive', () => {
  const blocks = getAbout('en').skills.map((group) => group.items.length)
  const story = skillsStory({ blocks })

  it('starts with nothing there and ends with every block and chip in its place', () => {
    const first = story.partsAt(0)
    const last = story.partsAt(story.ends)
    blocks.forEach((chips, block) => {
      expect(first[`block-${block}`].opacity).toBe(0)
      expect(last[`block-${block}`]).toMatchObject({ transform: AT_REST, opacity: 1 })
      for (let chip = 0; chip < chips; chip += 1) {
        expect(first[`chip-${block}-${chip}`].opacity).toBe(0)
        expect(last[`chip-${block}-${chip}`]).toMatchObject({ transform: 'scale(1, 1)', opacity: 1 })
      }
    })
  })

  it('is over in less than a second and a half', () => {
    expect(story.ends).toBeLessThan(1.5)
    expect(story.still).toBe(story.ends)
  })

  it('lands the lowest block first, and a block before its chips', () => {
    const early = story.partsAt(0.3)
    expect(early[`block-${blocks.length - 1}`].opacity).toBeGreaterThan(early['block-0'].opacity!)
    const landing = story.partsAt(0.45)
    expect(landing[`block-${blocks.length - 1}`].opacity).toBe(1)
    expect(landing['chip-0-0'].opacity).toBe(0)
  })
})

describe('the story of the community growth', () => {
  const story = growthStory({ before: 2800, after: 4100, locale: 'en' })

  it('rests on the two real counts, with the bars whole', () => {
    const rest = story.partsAt(GROWTH_STILL)
    expect(rest['num-before'].text).toBe('2,800')
    expect(rest['num-after'].text).toBe('4,100')
    expect(rest['fill-before'].transform).toBe('translate(0%, 0%)')
    expect(rest['fill-after'].transform).toBe('translate(0%, 0%)')
    expect(rest.gain).toMatchObject({ transform: 'scale(1, 1)', opacity: 1 })
    expect(rest.change.opacity).toBe(1)
    expect(rest.record.opacity).toBe(1)
    expect(rest.stage.opacity).toBe(1)
  })

  it('never shows a count above the real one, and counts on from the first to the second', () => {
    for (let t = 0; t < ROUND; t += 0.05) {
      const parts = story.partsAt(t)
      const shown = (name: string) => Number(parts[name].text!.replace(',', ''))
      expect(shown('num-before')).toBeLessThanOrEqual(2800)
      expect(shown('num-after')).toBeLessThanOrEqual(4100)
    }
    expect(story.partsAt(2.1)['num-after'].text).toBe('2,800')
  })

  it('stands each number on top of its own bar at every moment, however high the bar has come', () => {
    const share = 2800 / 4100
    const drop = (t: number, name: string) => Number(/var\(--bar-h\) \* (-?[\d.]+)/.exec(story.partsAt(t)[name].transform!)![1])
    const missing = (t: number, name: string) => Number(/, ([\d.]+)%\)/.exec(story.partsAt(t)[name].transform!)![1]) / 100
    const grown = (t: number) => Number(/, ([\d.]+)\)$/.exec(story.partsAt(t).gain.transform!)![1])
    for (let t = 0; t < ROUND; t += 0.05) {
      expect(drop(t, 'num-before'), `before, at ${t}`).toBeCloseTo(share * missing(t, 'fill-before'), 2)
      expect(drop(t, 'num-after'), `after, at ${t}`).toBeCloseTo(share * missing(t, 'fill-after') + (1 - share) * (1 - grown(t)), 2)
    }
    expect([drop(GROWTH_STILL, 'num-before'), drop(GROWTH_STILL, 'num-after')]).toEqual([0, 0])
  })

  it('writes the counts the way the language does', () => {
    expect(growthStory({ before: 2800, after: 4100, locale: 'id' }).partsAt(GROWTH_STILL)['num-after'].text).toBe('4.100')
  })

  it('starts with empty bars and tells the same round again and again', () => {
    expect(story.partsAt(0)['fill-before'].transform).toBe('translate(0%, 100%)')
    expect(story.partsAt(0).gain.opacity).toBe(0)
    expect(story.partsAt(1.3 + ROUND * 3)).toEqual(story.partsAt(1.3))
  })
})

describe('the story of the year on GitHub', () => {
  const story = activityStory({ weeks: 53, total: 1234, locale: 'en' })

  it('rests on the whole year and the real total, with no light on its way', () => {
    const rest = story.partsAt(story.still)
    expect(rest.count.text).toBe('1,234')
    for (let week = 0; week < 53; week += 1) {
      expect(rest[`week-${week}`]).toMatchObject({ transform: AT_REST, opacity: 1 })
      expect(rest[`glow-${week}`].opacity).toBe(0)
    }
  })

  it('fills the weeks in as a wave from the left and counts up meanwhile', () => {
    const early = story.partsAt(0.8)
    expect(early['week-0'].opacity).toBe(1)
    expect(early['week-52'].opacity).toBe(0)
    const counted = Number(early.count.text!.replace(',', ''))
    expect(counted).toBeGreaterThan(0)
    expect(counted).toBeLessThan(1234)
  })

  it('then walks a light across the weeks, from the left to the right, again and again', () => {
    const lit = (t: number) => {
      const parts = story.partsAt(t)
      return Array.from({ length: 53 }, (_, week) => parts[`glow-${week}`].opacity!).reduce((best, glow, week, all) => (glow > all[best] ? week : best), 0)
    }
    expect(lit(4)).toBeLessThan(lit(7))
    expect(lit(7)).toBeLessThan(lit(10))
    expect(lit(4 + 11.5)).toBe(lit(4))
  })

  it('writes the total the way the language does', () => {
    expect(activityStory({ weeks: 53, total: 1234, locale: 'id' }).partsAt(3).count.text).toBe('1.234')
  })
})

describe('the story of the big lockup', () => {
  const story = crowdStory()
  const STROKES = ['mark-left', 'mark-right', 'w-i', 'w-k', 'w-r', 'w-a-ring', 'w-a', 'w-r-end']
  /** Where the dot is at `t`, in the stage's units: its middle, its turn, and how it is pressed. */
  const dotAt = (t: number) => {
    const part = story.partsAt(t).dot
    const [, x, y, spun, sx, sy] = part.transform!.match(/translate\(([-\d.]+)cqw, ([-\d.]+)cqw\) rotate\(([-\d.]+)deg\) scale\(([-\d.]+), ([-\d.]+)\)/)!.map(Number)
    return { x: DOT.x + (x / 100) * STAGE.width, y: DOT.y + (y / 100) * STAGE.width, spun, sx, sy, seen: part.opacity }
  }

  it('starts with nothing drawn: no stroke of the lockup, no dot', () => {
    const first = story.partsAt(0)
    // Pushed past its start, so no hairline shows where a stroke begins.
    for (const stroke of STROKES) expect(first[stroke].dash).toBeGreaterThan(1)
    expect(first.dot.opacity).toBe(0)
    expect(first['w-k-arms'].transform).toBe('scale(0, 1)')
  })

  it('rests with the lockup whole, the dot on the i, and no eye shut or turned', () => {
    const rest = story.partsAt(CROWD_STILL)
    for (const stroke of STROKES) expect(rest[stroke].dash).toBe(0)
    expect(rest['w-k-arms'].transform).toBe('scale(1, 1)')
    expect(rest.dot).toMatchObject({ transform: 'translate(0cqw, 0cqw) rotate(0deg) scale(1, 1)', opacity: 1 })
    expect(rest['dot-eyes'].opacity).toBe(0)
    expect(rest['mark-lids'].transform).toBe('scale(1, 1)')
    expect(rest['mark-look'].transform).toBe('translate(0px, 0px)')
  })

  it('has the dot on the i before it first sets off, so it is seen to be the i\'s own', () => {
    expect(dotAt(LEAD + 0.2)).toMatchObject({ x: DOT.x, y: DOT.y, seen: 1, sx: 1, sy: 1 })
  })

  it('lands the dot exactly on each flat top in turn down the word, and back to the i', () => {
    const tops = [PERCHES.k, PERCHES.r, PERCHES.a, PERCHES.end]
    expect(LANDINGS.map((landing) => landing.x)).toEqual([...tops, ...[...tops].reverse().slice(1), DOT].map((top) => top.x))
    for (const landing of LANDINGS) {
      const dot = dotAt(landing.at)
      expect(dot.x).toBeCloseTo(landing.x, 1)
      // Its underside on the surface, upright and its own shape, at the instant it touches.
      expect(dot.y + DOT.size / 2).toBeCloseTo(landing.under, 1)
      expect(dot.spun).toBeCloseTo(0, 1)
      expect(dot.sy).toBeCloseTo(1, 2)
    }
    expect(LANDINGS[0].under).toBe(0)
    expect(LANDINGS[1].under).toBe(56)
  })

  it('throws it: level speed across, one gravity down, and no higher than 0.6 of itself over the higher place', () => {
    const [toK, toR] = LANDINGS
    const flight = Array.from({ length: 9 }, (_, step) => toK.at + 0.36 + step * 0.03).filter((t) => t < toR.at - 0.01).map(dotAt)
    const steps = (values: number[]) => values.slice(1).map((value, index) => value - values[index])
    const across = steps(flight.map((point) => point.x))
    for (const step of across) expect(step).toBeCloseTo(across[0], 0)
    // The change of the change of height is the same throughout: constant acceleration.
    const pull = steps(steps(flight.map((point) => point.y)))
    for (const each of pull) expect(each).toBeCloseTo(pull[0], 0)
    expect(pull[0]).toBeGreaterThan(0)
    const whole = Array.from({ length: 700 }, (_, step) => LEAD + step * 0.02).map(dotAt)
    // The k's top is the highest place it stands on.
    expect(Math.min(...whole.map((point) => point.y))).toBeGreaterThanOrEqual(PERCHES.k.y - DOT.size / 2 - 0.6 * DOT.size - 0.01)
  })

  it('gathers itself before a hop, is longer in the air, and pressed flat just after landing', () => {
    const [toK, toR] = LANDINGS
    expect(dotAt(toR.at - 0.2).sy).toBeGreaterThan(1.05)
    expect(dotAt(toK.at + 0.05).sy).toBeLessThan(0.85)
    expect(dotAt(toK.at + 0.05).sx).toBeGreaterThan(1.15)
    expect(dotAt(LEAD + 0.5 + 0.07).sy).toBeLessThan(0.9)
  })

  it('rests on the i for three to four seconds, every other round with eyes for a moment, the same round after round', () => {
    const home = LANDINGS[LANDINGS.length - 1].at
    for (const t of [home + 0.5, home + 2, home + 3.3]) expect(dotAt(t)).toMatchObject({ x: DOT.x, y: DOT.y, sy: 1, seen: 1 })
    expect(story.partsAt(home + 1.5)['dot-eyes'].opacity).toBe(0)
    expect(story.partsAt(home + CROWD_ROUND + 1.5)['dot-eyes'].opacity).toBe(1)
    expect(dotAt(LEAD + CROWD_ROUND * 2 + 2)).toEqual(dotAt(LEAD + CROWD_ROUND * 4 + 2))
  })

  it('has the mark\'s eyes follow the dot while it is on its way, and blink at uneven times', () => {
    expect(story.partsAt(LANDINGS[1].at)['mark-look'].transform).not.toBe('translate(0px, 0px)')
    const shut = Array.from({ length: 600 }, (_, step) => 4 + step * 0.05).filter((t) => story.partsAt(t)['mark-lids'].transform !== 'scale(1, 1)')
    expect(shut.length).toBeGreaterThan(5)
  })
})

describe('the story of the letter', () => {
  const WRITTEN = ['Hi Ikrar, our model', 'works in the notebook.', 'Can you help us', 'ship it?']
  const story = letterStory({ lines: WRITTEN })
  const closeness = (t: number) => Number(story.partsAt(t).cam.transform!.match(/scale\(([\d.]+)/)![1]) * SHEET

  it('starts with nothing there, and rests typed, sent and answered, seen whole', () => {
    const first = story.partsAt(0)
    expect(first.card.opacity).toBe(0)
    expect(first.shape.opacity).toBe(0)
    expect(first.trail.dash).toBeGreaterThan(1)
    const rest = story.partsAt(LETTER_STILL)
    WRITTEN.forEach((line, index) => expect(rest[`line-${index}`].text).toBe(line))
    for (const part of ['reply-0', 'reply-1']) expect(rest[part]).toMatchObject({ transform: 'translate(0px, 0px)', opacity: 1 })
    expect(rest.cam.transform).toBe('translate(0%, 0%) scale(0.5, 0.5)')
    expect(rest.trail.dash).toBe(0)
    expect(rest.stamp).toMatchObject({ transform: 'scale(1, 1) rotate(0deg)', opacity: 1 })
    expect(rest.pointer.opacity).toBe(0)
    expect(rest.stage.opacity).toBe(1)
  })

  it('types the letter a letter at a time at one speed, a line at a time, the caret at the end of the line being typed', () => {
    const lines = (t: number) => WRITTEN.map((_, line) => story.partsAt(t)[`line-${line}`].text!)
    expect(lines(0.95)[0]).toMatch(/^H?\|$/)
    const [first, second] = lines(1.4)
    expect(WRITTEN[0].startsWith(first.replace('|', ''))).toBe(true)
    expect(first.endsWith('|')).toBe(true)
    expect(first.length).toBeGreaterThan(3)
    expect(second).toBe('')
    // Never a letter of a line before the line above it is whole, and never fewer letters than a moment before.
    let before = 0
    for (let t = 0.8; t < 4.4; t += 0.02) {
      const now = lines(t).map((line) => line.replace('|', ''))
      now.slice(1).forEach((line, index) => expect(line === '' || now[index] === WRITTEN[index]).toBe(true))
      const count = now.join('').length
      expect(count - before).toBeLessThanOrEqual(1)
      expect(count).toBeGreaterThanOrEqual(before)
      before = count
    }
    expect(lines(4.31).map((line) => line.replace('|', ''))).toEqual(WRITTEN)
    // Sent, the caret is gone.
    expect(lines(PRESSED + 0.1)).toEqual(WRITTEN)
  })

  it('goes in close on the caret, closer on the button, out with the plane, in on the answer and back to the whole', () => {
    expect(closeness(0.3)).toBe(1)
    expect(closeness(2.5)).toBeGreaterThan(1.45)
    expect(closeness(PRESSED)).toBeGreaterThan(closeness(2.5))
    expect(closeness(FLIES.from + 1.4)).toBeLessThan(1.3)
    expect(closeness(LANDS + 0.8)).toBeGreaterThan(1.35)
    expect(closeness(LETTER_STILL)).toBe(1)
    // Never showing past the frame's edges, and never moving by a jump.
    for (let t = 0; t < LETTER_ROUND; t += 0.05) {
      const [, x, y] = story.partsAt(t).cam.transform!.match(/translate\(([-\d.]+)%, ([-\d.]+)%\)/)!.map((value) => Number(value) * SHEET)
      const close = closeness(t)
      expect(x).toBeLessThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(0)
      expect(x).toBeGreaterThanOrEqual(-(close - 1) * 100 - 0.03)
      expect(y).toBeGreaterThanOrEqual(-(close - 1) * 100 - 0.03)
      const next = closeness(t + 0.05)
      expect(Math.abs(next - close)).toBeLessThan(0.08)
    }
  })

  it('sends it as a plane: out of the button as small as its sign, along the trail it draws, into the answer', () => {
    const start = planeAt(FLIES.from)
    expect(start).toMatchObject({ x: BUTTON_AT.x, y: BUTTON_AT.y, grown: 0.55 })
    expect(story.partsAt(FLIES.from - 0.02)['sign-plane'].opacity).toBe(1)
    expect(story.partsAt(FLIES.from + 0.02)['sign-plane'].opacity).toBe(0)
    expect(story.partsAt(FLIES.from + 0.02).shape).toMatchObject({ opacity: 1, fill: 'var(--paper)' })
    const half = FLIES.from + FLIES.lasts * 0.6
    // As much of the trail is drawn as the plane has flown.
    expect(story.partsAt(half).trail.dash).toBeCloseTo(1.02 * (1 - planeAt(half).flown), 2)
    const end = planeAt(LANDS)
    // It comes down at the bubble's left side, not in its middle.
    expect(end.x).toBeCloseTo(LANDING.x, 1)
    expect(end.y).toBeCloseTo(LANDING.y, 1)
    expect(LANDING.x).toBeLessThan(BUBBLE.x + BUBBLE.w / 4)
    expect(LANDING.y).toBe(BUBBLE_AT.y)
    // One smooth curve: it never turns sharply from one moment to the next.
    const headings = Array.from({ length: 120 }, (_, step) => planeAt(FLIES.from + (FLIES.lasts * (step + 1)) / 122).angle)
    headings.slice(1).forEach((angle, index) => expect(Math.abs(angle - headings[index])).toBeLessThan(12))
  })

  it('is sent with a bounce: the button shrinks under the press, springs out past its size, and the plane leaves on the way up, level as its sign', () => {
    const button = (t: number) => Number(story.partsAt(t).button.transform!.match(/scale\(([\d.]+)/)![1])
    expect(button(PRESSED - 0.3)).toBe(1)
    expect(button(PRESSED)).toBeLessThan(0.86)
    const sizes = Array.from({ length: 40 }, (_, step) => button(PRESSED + step * 0.02))
    expect(Math.max(...sizes)).toBeGreaterThan(1.1)
    expect(button(PRESSED + 0.8)).toBe(1)
    // It leaves while the button is growing, pointing the way its sign did, and already moving.
    expect(button(FLIES.from + 0.03)).toBeGreaterThan(button(FLIES.from))
    expect(Math.abs(planeAt(FLIES.from).angle)).toBeLessThan(5)
    expect(planeAt(FLIES.from + 0.1).flown).toBeGreaterThan(0.015)
  })

  it('leaves a trail of dashes that is taken away again from behind, slowly, until none is left', () => {
    const drawn = (name: string, t: number) => 1 - story.partsAt(t)[name].dash! / 1.02
    const during = FLIES.from + FLIES.lasts * 0.7
    // Behind the plane the trail is there; further back it is already taken away, whole, not dimmed.
    expect(drawn('trail', during)).toBeGreaterThan(drawn('trail-gone', during))
    expect(drawn('trail-gone', during)).toBeGreaterThan(0)
    // Never a jump in what is taken away.
    for (let t = FLIES.from; t < LANDS + 1.5; t += 0.05) expect(drawn('trail-gone', t + 0.05) - drawn('trail-gone', t)).toBeLessThan(0.06)
    expect(drawn('trail-gone', LANDS + 1.3)).toBeCloseTo(1, 3)
    expect(drawn('trail-gone', LETTER_STILL)).toBeCloseTo(1, 3)
  })

  it('ties the answer back to the letter: once it is stamped a whole line is drawn from the bubble to the card, and the card nods as it arrives', () => {
    // Negative: the line is drawn from its far end, the bubble, back to its start at the card.
    const drawn = (t: number) => 1 + story.partsAt(t).link.dash! / 1.02
    expect(drawn(LANDS + 3)).toBeCloseTo(0, 3)
    const growing = Array.from({ length: 30 }, (_, step) => drawn(LANDS + 3.2 + step * 0.05))
    growing.slice(1).forEach((now, index) => expect(now).toBeGreaterThanOrEqual(growing[index]))
    expect(drawn(LETTER_STILL)).toBeCloseTo(1, 3)
    const card = (t: number) => Number(story.partsAt(t).card.transform!.match(/scale\(([\d.]+)/)![1])
    expect(card(LANDS + 3)).toBe(1)
    expect(Math.max(...Array.from({ length: 30 }, (_, step) => card(LANDS + 4.2 + step * 0.02)))).toBeGreaterThan(1.01)
    expect(card(LETTER_STILL)).toBeCloseTo(1, 2)
  })

  it('bursts the plane itself open into the answer: one outline, at once, past its size and back', () => {
    const points = (t: number) => story.partsAt(t).shape.d!.match(/-?[\d.]+/g)!.map(Number)
    const width = (t: number) => {
      const across = points(t).filter((_, index) => index % 2 === 0)
      return Math.max(...across) - Math.min(...across)
    }
    // The same number of points before and after, so each has somewhere to go.
    expect(points(LANDS - 0.1)).toHaveLength(points(LANDS + 2).length)
    expect(width(LANDS - 0.1)).toBeLessThan(30)
    expect(story.partsAt(LANDS - 0.1).shape.fill).toBe('var(--paper)')
    // A tenth of a second after it is down it is the dark box already, and bigger than it will be.
    expect(story.partsAt(LANDS + 0.1).shape.fill).toBe('var(--ink)')
    const widest = Math.max(...Array.from({ length: 30 }, (_, step) => width(LANDS + step * 0.02)))
    expect(widest).toBeGreaterThan(BUBBLE.w * 1.1)
    expect(width(LANDS + 2)).toBeCloseTo(BUBBLE.w, 0)
    // It bursts from where the plane struck, at its left, out to the right: its left side stays, its right side shoots out.
    const sides = (t: number) => {
      const across = points(t).filter((_, index) => index % 2 === 0)
      return { left: Math.min(...across), right: Math.max(...across) }
    }
    for (let step = 3; step < 30; step++) expect(Math.abs(sides(LANDS + step * 0.02).left - BUBBLE.x)).toBeLessThan(1)
    expect(sides(LANDS + 0.1).right).toBeLessThan(sides(LANDS + 0.2).right)
    // It arrives at speed.
    expect(planeAt(LANDS).flown - planeAt(LANDS - 0.1).flown).toBeGreaterThan(0.04)
  })

  it('is answered: dots while someone types, then the lines, then the stamp; and the same round after round', () => {
    const typing = story.partsAt(LANDS + 1.3)
    expect(typing.shape).toMatchObject({ opacity: 1, fill: 'var(--ink)' })
    expect(typing['dot-1'].opacity).toBe(1)
    expect(typing['reply-0'].opacity).toBe(0)
    expect(typing.stamp.opacity).toBe(0)
    const written = story.partsAt(LANDS + 3)
    expect(written['dot-1'].opacity).toBe(0)
    expect(written['reply-0'].opacity).toBe(1)
    expect(story.partsAt(1.5 + LETTER_ROUND)).toEqual(story.partsAt(1.5 + LETTER_ROUND * 3))
  })
})

describe('the letter scene on a phone', () => {
  const { CARD, BUBBLE: ANSWER, FRAME, LANDING: DOWN, flightAt } = LAYOUTS.tall
  const told = letterStory({ lines: ['Hi Ikrar, we need a', 'model trained and', 'shipped. Are you', 'free to talk?'], layout: 'tall' })

  it('stands the letter above and the answer under it, both whole inside the frame', () => {
    expect(CARD.y + CARD.h).toBeLessThan(ANSWER.y)
    for (const box of [CARD, ANSWER]) {
      expect(box.x).toBeGreaterThan(FRAME.w * 0.07)
      expect(box.x + box.w).toBeLessThan(FRAME.w * 0.93)
      expect(box.y).toBeGreaterThan(FRAME.h * 0.1)
      expect(box.y + box.h).toBeLessThan(FRAME.h * 0.9)
    }
  })

  it('draws the letter larger than the wide layout does at a phone\'s width', () => {
    // Units of the frame per unit of width: the fewer the frame has, the larger each is drawn.
    expect(FRAME.w).toBeLessThan(LAYOUTS.wide.FRAME.w * 0.7)
  })

  it('flies the plane down to the answer\'s left side, arriving left to right, and never out of the frame', () => {
    const end = flightAt(1)
    expect(end.x).toBeCloseTo(DOWN.x, 1)
    expect(end.y).toBeCloseTo(DOWN.y, 1)
    expect(Math.abs(end.angle)).toBeLessThan(30)
    for (let share = 0; share <= 1; share += 0.05) {
      const at = flightAt(share)
      expect(at.x).toBeGreaterThan(FRAME.w * 0.07)
      expect(at.x).toBeLessThan(FRAME.w * 0.93)
    }
  })

  it('tells the same story as the wide layout: typed, sent, answered', () => {
    const still = told.partsAt(told.still)
    expect(still['line-3'].text).toBe('free to talk?')
    expect(still.stamp.opacity).toBe(1)
    expect(planeAt(FLIES.from + FLIES.lasts, 'tall').x).toBeCloseTo(DOWN.x, 1)
  })
})
