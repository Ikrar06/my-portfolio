import { at, type Curve } from '@/lib/scene/curve'

/**
 * Where everything in the finance dashboard's scene stands, in the drawing's
 * own units: the uploaded sheet on the left, the batch it is read into in the
 * middle, and the OPEX chart of budget lines on the right. No figure here is
 * data: the bars are shapes of a made-up budget, as the study's own
 * screenshots use dummy data.
 */
export const VIEW = { w: 480, h: 432 } as const
/** Nothing comes closer to the edge of the drawing than this. */
export const MARGIN = 24
const MIDDLE = 232
/** How far apart the rows are, in the sheet as in the batch, so a row is read straight across. */
const ROW_DY = [-75, -25, 25, 75] as const

/** One row of cells, from the row's middle: where each cell starts and how wide it is. */
export const CELLS = [
  { x: -40, w: 24 },
  { x: -12, w: 28 },
  { x: 20, w: 20 },
] as const
export const CELL_H = 18

/** The uploaded sheet: its middle, its size, the rule of its header and where its rows of cells sit, from its middle. */
export const SHEET = { ...at(MARGIN + 58, MIDDLE - 10), w: 100, h: 230, r: 16 } as const
export const SHEET_RULE = -95
export const SHEET_ROWS = ROW_DY.map((dy) => dy + 10)

/** The batch the rows wait in, and the place of each row in it. */
export const BATCH = { ...at(224, MIDDLE), w: 142, h: 210, r: 16 } as const
export const ROWS = ROW_DY.map((dy) => at(BATCH.x - 15, BATCH.y + dy))
/** What a row is joined with from master data: where it starts to the right of the row's middle, and how wide. */
export const TAG = { x: 44, w: 24 } as const

/**
 * The chart: budget lines laid along from one edge. For each its height, how
 * long its budget is and how much of it is realised at the end.
 */
export const BAR_H = 34
export const BAR_X = 348
export const BARS = [
  { y: MIDDLE - 60, budget: 104, realised: 0.74 },
  { y: MIDDLE, budget: 84, realised: 0.82 },
  { y: MIDDLE + 60, budget: 108, realised: 0.58 },
] as const
/** Which budget line each row belongs to: not in the order they came. */
export const ROUTE = [1, 0, 2, 1] as const

/** Packets are this size, and start clear of the batch's edge. */
export const PACKET = { w: 16, h: 12 } as const
/** The track from just past the batch's edge, beside each row, to the start of its budget line. */
export const TRACKS: readonly Curve[] = ROUTE.map((bar, row) => {
  const from = at(BATCH.x + BATCH.w / 2 + 14, ROWS[row].y)
  const to = at(BAR_X - 2, BARS[bar].y)
  const reach = (to.x - from.x) / 2
  return [from, at(from.x + reach, from.y), at(to.x - reach, to.y), to]
})

/**
 * Where the type is set: the line the names over the sheet, the batch and the
 * chart stand on, and the top of the legend under the chart.
 */
export const LABELS = { over: SHEET.y - SHEET.h / 2 - 16, legend: BARS[2].y + BAR_H / 2 + 22 } as const
