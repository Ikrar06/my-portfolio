import { at, type Curve } from '@/lib/scene/curve'

/**
 * Where everything in SINORA's scene stands, in the drawing's own units, each
 * thing in a band of its own: the recording across the top, under it the
 * transcript on the left and the minutes on the right, and between those two a
 * gutter that belongs to the ball and to the ties it draws. No meeting is
 * shown: the wave and the lines are made up.
 */
export const VIEW = { w: 480, h: 428 } as const
/** Nothing but the running recording comes closer to the edge than this. */
export const MARGIN = 24
/** Where the running recording comes in and goes out: it fades over this stretch instead of being cut. */
export const EDGE = { from: 8, fade: 36 } as const

/** The recording: the line its wave stands on, and how far apart its bars are. */
export const MID = 108
export const PITCH = 12
/** How wide a bar is drawn, with round ends that go past its height by half of this. */
export const WAVE_W = 7
/** Where the ball listens. The recording runs past under it. */
export const PLAYHEAD = VIEW.w / 2
/** The line each of the three speakers gets once the ball has told them apart, and how tall a bar is there. */
export const LANES = [MID - 28, MID, MID + 28] as const
export const LANE_SHARE = 0.27

/** Who speaks when, and how loud: half the height of each bar. Between two turns there is a breath of one bar. */
const SPOKEN = [
  { speaker: 0, halves: [10, 22, 34, 26, 36, 20, 12] },
  { speaker: 1, halves: [12, 28, 20, 30, 14] },
  { speaker: 0, halves: [14, 24, 30, 16] },
  { speaker: 2, halves: [10, 26, 18, 34, 28, 36, 14] },
  { speaker: 1, halves: [16, 30, 22, 26, 10] },
] as const

export type Bar = { readonly at: number; readonly half: number; readonly speaker: number }
export type Turn = { readonly speaker: number; readonly from: number; readonly to: number }

/** The number of the bar each turn starts on, with the breaths counted in. */
const startOf = (turn: number) => SPOKEN.slice(0, turn).reduce((sum, { halves }) => sum + halves.length + 1, 0)
/** Every bar, `at` counted along the recording from its first one. */
export const BARS: readonly Bar[] = SPOKEN.flatMap(({ speaker, halves }, turn) => halves.map((half, index) => ({ at: (startOf(turn) + index) * PITCH, half, speaker })))
/** Every turn, from its first bar to its last. */
export const TURNS: readonly Turn[] = SPOKEN.map(({ speaker, halves }, turn) => ({ speaker, from: startOf(turn) * PITCH, to: (startOf(turn) + halves.length - 1) * PITCH }))
export const LENGTH = TURNS[TURNS.length - 1].to
/** Where the recording's first bar stands once it is seen whole, and the mark of each speaker before it. */
export const WHOLE_X = 62
export const MARK_X = 34

/** The ball that listens, writes and looks for the quotes. */
export const BALL_R = 12

/** The transcript: a line to a turn, as long as the turn was, from `x` to `to`. */
export const ROW_H = 14
const ROW_X = 60
export const ROWS = TURNS.map(({ speaker, from, to }, row) => ({ speaker, x: ROW_X, to: ROW_X + 38 + (to - from) * 1.25, y: 216 + row * 38 }))

/** The sheet of the minutes, and on it the numbered paragraphs of two lines each. */
export const SHEET = { x: 272, y: 194, w: 184, h: 210, r: 16 } as const
export const LINE_H = 9
const LINE_X = SHEET.x + 38
export const PARAGRAPHS = [
  { y: 226, lines: [{ x: LINE_X, to: 436 }, { x: LINE_X, to: 396 }] },
  { y: 280, lines: [{ x: LINE_X, to: 428 }, { x: LINE_X, to: 410 }] },
  { y: 334, lines: [{ x: LINE_X, to: 436 }, { x: LINE_X, to: 382 }] },
] as const
/** How far from the paragraph's middle its two lines are, and where its number stands. */
export const LINE_DY = [-9, 9] as const
export const NUMBER_X = SHEET.x + 17

/** Round the paragraph with no quote: it and the button that confirms it. */
export const FLAG = { x: SHEET.x + 6, y: 312, w: SHEET.w - 12, h: 86, r: 11 } as const
export const BUTTON = at(SHEET.x + SHEET.w / 2, 374)
/** Where the pointer comes from and where its tip presses: the button's lower edge, under the word, so the word stays readable. */
export const POINTER = { from: at(462, 418), press: at(BUTTON.x + 20, BUTTON.y + 8) } as const

/** The gutter, and the ball's place in it beside each paragraph. */
export const GUTTER = { from: Math.max(...ROWS.map((row) => row.to)) + ROW_H / 2, to: SHEET.x } as const
export const HOMES = PARAGRAPHS.map(({ y }) => at(SHEET.x - BALL_R - 5, y))

/** Which turn each paragraph is tied to. The last paragraph has none. */
const QUOTED = [0, 3] as const
export const LINKS = QUOTED.map((row, paragraph) => {
  const from = at(SHEET.x, PARAGRAPHS[paragraph].y)
  const to = at(ROWS[row].to + ROW_H / 2, ROWS[row].y)
  const reach = (from.x - to.x) / 2
  const curve: Curve = [from, at(from.x - reach, from.y), at(to.x + reach, to.y), to]
  return { row, curve }
})
/** The stretch of a quoted line that is the quote: from here to the line's end, where the tie arrives. */
export const QUOTE_X = [104, 88] as const
/** Where the ball stands when it touches a quote: just off the end of its line. */
export const TOUCHES = LINKS.map(({ row }) => at(ROWS[row].to + ROW_H / 2 + BALL_R + 3, ROWS[row].y))
