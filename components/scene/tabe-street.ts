import { at } from '@/lib/scene/curve'

/**
 * The street Tabe Lontara's scene walks along, in the units of its drawing:
 * where everything on it stands. A frame's width of it is seen at a time. A
 * phone stands at its beginning and another at its end, a round further on.
 * Everything keeps to a band of its own from top to bottom, so nothing ever
 * lies over anything else: the agent's name, its rail and the agent; the
 * complaint; the ground; the name of the stop; the tracking number.
 */
export const FRAME = { w: 300, h: 360 } as const
/** From the frame the walk begins in to the frame it ends in. */
export const SPAN = 1070
export const GROUND = 276
/** The complaint stands on the ground's upper edge. */
export const FLOOR = GROUND - 5

/** A screen of the app as large as the scene shows it, and as small as it stands on the street. */
export const PHONE = { h: 0.84 * FRAME.h, small: 0.62 } as const
const standing = FLOOR - (PHONE.h * PHONE.small) / 2
/** Where the phone stands: left of the middle at first, with room beside it for what comes out of it, and in the middle at the end. */
export const FIRST = at(84, standing)
export const LAST = at(FRAME.w / 2, standing)

/** Where the complaint stands: beside the citizen's phone, at each of the agent's steps, before the officer, before the form. */
export const HOME = 204
export const STEPS = 4
export const STEP_AT = (step: number) => 352 + step * 126
export const OFFICER = 890
export const LONTARA = 1052

/** The agent rides a rail over its four steps. At each it comes down until its stamp touches the complaint. */
export const RAIL = { y: 46, from: STEP_AT(0) - 58, to: STEP_AT(STEPS - 1) + 58 } as const
export const AGENT = { rest: 108, press: 166, h: 54, stamp: 14 } as const
/** The step that merges the same complaint from nearby, and where that one waits. */
export const MERGE = { step: 2, from: STEP_AT(2) + 74 } as const

export const SCREEN = { x: OFFICER, y: 110, w: 124, h: 80 } as const
export const FORM = { x: LONTARA, y: FLOOR - 64, w: 104, h: 128, lines: 3 } as const

/** Everything named under the street, from left to right, by the name of its part. */
export const STOPS = [
  { name: 'home', x: HOME },
  ...Array.from({ length: STEPS }, (_, step) => ({ name: `step-${step}`, x: STEP_AT(step) })),
  { name: 'officer', x: OFFICER },
  { name: 'draft', x: LONTARA },
] as const

/**
 * What passes behind the street. The further a layer, the slower it goes. Each
 * is a row that repeats a whole number of times along the street, so it stands
 * at the end as at the start.
 */
const layer = (pace: number, times: number) => {
  const repeats = (SPAN * pace) / times
  return { pace, repeats, copies: Math.ceil((SPAN * pace + FRAME.w) / repeats) }
}
export const LAYERS = { sky: layer(0.35, 1), houses: layer(0.6, 2) } as const

type Building = { x: number; w: number; h: number; roof: number }
/** Blocks on the horizon, and a row of houses before them. All of them stay under the agent. */
export const SKY: readonly Building[] = [
  { x: 20, w: 44, h: 78, roof: 0 },
  { x: 72, w: 34, h: 56, roof: 0 },
  { x: 168, w: 50, h: 84, roof: 0 },
  { x: 226, w: 36, h: 62, roof: 0 },
  { x: 312, w: 46, h: 72, roof: 0 },
]
export const HOUSES: readonly Building[] = [
  { x: 18, w: 72, h: 30, roof: 22 },
  { x: 150, w: 64, h: 34, roof: 20 },
  { x: 230, w: 56, h: 26, roof: 18 },
]
