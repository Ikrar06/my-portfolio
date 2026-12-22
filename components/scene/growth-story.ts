import { n, popped, rounded, shift, size, turn, type Parts } from '@/lib/scene/draw'
import { along, clamp, easeExit, easeOut, give, mix, plop } from '@/lib/scene/shape'
import { sceneTiming } from '@/lib/motion/tokens'

/**
 * The story of the community's growth (FIG. 04), told over and over: a bar
 * rises to where the following stood, its number on top of it, a second one rises as far, and what was
 * gained lands on top of it in the accent and looks up at its own number,
 * which counts on from the first. The old level is ruled across, the change
 * is stamped beside it and the record month is noted. Then all of it rests,
 * sinks away and starts again.
 */
export type GrowthInput = { before: number; after: number; locale: string }

const RULE = { from: 0.15, lasts: 0.5 } as const
const BEFORE = { from: 0.45, lasts: 0.9 } as const
const AFTER = { from: 1.25, lasts: 0.8 } as const
/** What was gained lands here, and its number counts while it settles. */
const GAIN = { from: 2.15, counts: 0.9 } as const
const LEVEL = { from: 2.9, lasts: 0.45 } as const
const CHANGE = { from: 3.25, lasts: 0.4 } as const
const RECORD = { from: 3.85, lasts: 0.5 } as const
const EYES = { from: GAIN.from + 0.35, blinks: [4.6, 6.3], blink: 0.16 } as const
const LEAVES = 7.6

export const ROUND = LEAVES + sceneTiming.recede + 0.5
export const STILL = LEAVES - 0.4

export function growthStory({ before, after, locale }: GrowthInput) {
  const format = new Intl.NumberFormat(locale)
  /** How much of the tallest bar the first one is. */
  const share = before / after
  /** A number stands on its bar: it is as far down as the bar is short of its height, in shares of the tallest, to a third of a pixel. */
  const lowered = (short: number) => `translate(0px, calc(var(--bar-h) * ${Math.round(short * 1000) / 1000}))`

  function partsAt(time: number): Parts {
    const t = time % ROUND
    const gone = easeExit(along(t, LEAVES, sceneTiming.recede))
    const rose = easeOut(along(t, BEFORE.from, BEFORE.lasts))
    const followed = easeOut(along(t, AFTER.from, AFTER.lasts))
    const landed = plop(t, GAIN.from)
    const hit = give(t, GAIN.from + sceneTiming.plop * 0.45) * 0.14
    const gained = landed * (1 - hit)
    const counted = easeOut(along(t, GAIN.from, GAIN.counts))
    const stamped = along(t, CHANGE.from, CHANGE.lasts)
    const noted = easeOut(along(t, RECORD.from, RECORD.lasts))
    const shut = Math.max(...EYES.blinks.map((at) => Math.sin(Math.PI * along(t, at, EYES.blink))))

    return rounded({
      stage: { opacity: 1 - gone, transform: `translate(0px, ${n(8 * gone)}px)` },
      rule: { transform: size(easeOut(along(t, RULE.from, RULE.lasts)), 1) },
      'fill-before': { transform: shift(0, 100 * (1 - rose)) },
      'fill-after': { transform: shift(0, 100 * (1 - followed)) },
      // Pressed flat as it lands, it gives as much sideways as it loses in height.
      gain: { transform: size(landed * (1 + hit), gained), opacity: popped(landed) },
      'num-before': { transform: lowered(share * (1 - rose)), opacity: clamp(rose * 3), text: format.format(Math.round(before * rose)) },
      'num-after': { transform: lowered(share * (1 - followed) + (1 - share) * (1 - gained)), opacity: clamp(followed * 3), text: format.format(Math.round(mix(before * followed, after, counted))) },
      level: { transform: size(easeOut(along(t, LEVEL.from, LEVEL.lasts)), 1) },
      // Stamped: it comes down large and askew and settles straight.
      change: { transform: `${size(mix(1.7, 1, easeOut(stamped)))} ${turn(mix(-12, 0, easeOut(stamped)))}`, opacity: clamp(stamped * 5) },
      record: { transform: `translate(0px, ${n(10 * (1 - noted))}px)`, opacity: clamp(noted * 2) },
      eyes: { opacity: clamp(along(t, EYES.from, 0.15)), transform: `translate(0px, ${n(-1.5 * counted)}px)` },
      lids: { transform: size(1, 1 - 0.88 * shut) },
    })
  }

  return { partsAt, still: STILL }
}
