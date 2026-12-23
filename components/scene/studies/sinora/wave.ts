import { BALL_R, BARS, EDGE, LANE_SHARE, LANES, LENGTH, MID, PLAYHEAD, VIEW, WAVE_W, WHOLE_X } from '@/components/scene/studies/sinora/layout'
import { along, mix, swing } from '@/lib/scene/shape'

/**
 * The recording of SINORA's scene. It runs past under the ball like a tape,
 * and what the ball has heard parts into a line for each speaker. When all of
 * it has been heard it comes back to the middle, to be seen whole.
 */

/** How far before the ball the recording starts, how fast it runs in units a second, and how far past the ball it is let run. */
const LEAD = 96
const SPEED = 112
const PAST = 40
/** The stretch behind the ball over which a bar finds its speaker's line. */
const PART = 36
/** The tape runs out softly: the time, in seconds, its speed dies away in. */
const RUN_OUT = 0.12

/** The moment the ball hears the place `at` along the recording. */
export const heardOf = (at: number) => (LEAD + at) / SPEED
/** The moment the last bar is past the ball and in its line. */
export const HEARD = heardOf(LENGTH + PAST)
export const SLIDE = { from: HEARD + 0.24, lasts: 0.9 } as const

const heardBy = (t: number) => Math.min(t, HEARD) * SPEED - LEAD

/** Where the recording's first bar is. */
function tapeAt(t: number): number {
  const ranOut = t > HEARD ? SPEED * RUN_OUT * (1 - Math.exp(-(t - HEARD) / RUN_OUT)) : 0
  return mix(PLAYHEAD - heardBy(t) - ranOut, WHOLE_X, swing(along(t, SLIDE.from, SLIDE.lasts)))
}

/** Every bar at `t`: where its middle is and half its height. */
export function barsAt(t: number): { x: number; y: number; half: number }[] {
  const tape = tapeAt(t)
  const heard = heardBy(t)
  return BARS.map(({ at, half, speaker }) => {
    const parted = swing((heard - at) / PART)
    return { x: tape + at, y: mix(MID, LANES[speaker], parted), half: half * mix(1, LANE_SHARE, parted) }
  })
}

const tenth = (value: number) => Math.round(value * 10) / 10
/** The bars as one path: a stroke up and down for each that is in the frame. */
export const waveAt = (t: number): string =>
  barsAt(t)
    .filter(({ x }) => x > EDGE.from - 4 && x < VIEW.w - EDGE.from + 4)
    .map(({ x, y, half }) => `M${tenth(x)} ${tenth(y - half)}V${tenth(y + half)}`)
    .join('')

/**
 * The line the ball rides on: as high as it has to be to clear every bar under
 * it, without their every jag. Each place first takes the most that is needed
 * near it and is then smoothed with its neighbours. Worked out once, a place
 * for every `STEP` units.
 */
const STEP = 2
/** The room kept between the ball and a bar, and how far to each side a place looks and is smoothed. */
const ROOM = 2
const NEAR = 9
const SOFT = 7
const START = -LEAD - 40
const PLACES = Math.ceil((LENGTH + PAST + 40 - START) / STEP) + 1
/** How high the ball's middle has to be over a bar `aside` from it. */
const REACH = BALL_R + WAVE_W / 2 + ROOM
const over = (half: number, aside: number) => half + Math.sqrt(Math.max(0, REACH ** 2 - aside ** 2))
const NEEDED = Array.from({ length: PLACES }, (_, place) => {
  const here = START + place * STEP
  const under = BARS.map(({ at, half }) => ({ half, aside: Math.max(0, Math.abs(at - here) - NEAR) })).filter(({ aside }) => aside < REACH)
  return Math.max(REACH, ...under.map(({ half, aside }) => over(half, aside)))
})
const REACHES = Math.ceil((SOFT * 3) / STEP)
const WEIGHTS = Array.from({ length: REACHES * 2 + 1 }, (_, index) => Math.exp(-(((index - REACHES) * STEP) ** 2) / (2 * SOFT ** 2)))
const WHOLE = WEIGHTS.reduce((total, weight) => total + weight, 0)
const CREST = NEEDED.map((_, place) => WEIGHTS.reduce((sum, weight, index) => sum + (NEEDED[place + index - REACHES] ?? REACH) * weight, 0) / WHOLE)

/** How high the ball's middle is while it listens at `t`. */
export function ridingAt(t: number): number {
  const place = (heardBy(t) - START) / STEP
  const low = Math.floor(place)
  return MID - mix(CREST[low], CREST[low + 1] ?? CREST[low], place - low)
}
