import { n, popped, rounded, size, type Parts } from '@/lib/scene/draw'
import { along, clamp, easeOut, plop } from '@/lib/scene/shape'

/**
 * The story of the year on GitHub (FIG. 05): the weeks fill in as a wave from
 * the left, the number of contributions counts up beside them, and from then
 * on a light walks slowly across the weeks, again and again. The calendar
 * itself never goes away, so there is nothing to read that a moment hides.
 */
export type ActivityInput = { weeks: number; total: number; locale: string }

/** Seconds: the wave sets off, and one week follows the last this much later. */
const WAVE = { from: 0.25, apart: 0.022, lasts: 0.45 } as const
const COUNT = { from: 0.35, lasts: 1.7 } as const
/** The light: when it first sets off, how long it takes to cross the year, and how long it stays away. */
const LIGHT = { from: 2.6, crosses: 9, away: 2.5 } as const
/** Weeks on each side of the light that feel it, and how far a week under it rises, in px. */
const REACH = 2.4
const LIFT = 3

/** The moment shown when nothing may move: the year whole, the number counted, no light on its way. */
export const STILL = 2.4

export function activityStory({ weeks, total, locale }: ActivityInput) {
  const format = new Intl.NumberFormat(locale)

  function partsAt(time: number): Parts {
    const parts: Parts = {}
    const since = time - LIGHT.from
    const round = LIGHT.crosses + LIGHT.away
    // Where the light is, in weeks; it starts and ends out of reach of the first and the last.
    const at = since < 0 ? -Infinity : (((since % round) / LIGHT.crosses) * (weeks + REACH * 2)) - REACH
    for (let week = 0; week < weeks; week += 1) {
      const start = WAVE.from + week * WAVE.apart
      const grown = plop(time, start, WAVE.lasts)
      const near = clamp(1 - Math.abs(week - at) / REACH)
      const lit = near * near * (3 - 2 * near)
      parts[`week-${week}`] = { transform: `translate(0px, ${n(-LIFT * lit)}px) ${size(1, grown)}`, opacity: popped(grown) }
      parts[`glow-${week}`] = { opacity: lit }
    }
    parts.count = { text: format.format(Math.round(total * easeOut(along(time, COUNT.from, COUNT.lasts)))) }
    return rounded(parts)
  }

  return { partsAt, still: STILL }
}
