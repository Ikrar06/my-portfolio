import { at, type Curve, type Point } from '@/lib/scene/curve'

/**
 * Where everything of the ICONNET sales scene stands, in the drawing's own
 * units. Six exports in a row at the top, the one customer row they are
 * joined into across the middle, and a map of Sulawesi below. Nothing here
 * moves; story.ts says when and how far.
 */
export const VIEW = { w: 480, h: 432 } as const

/** The rail of the application ID: one customer, the same row in every file. */
export const KEY_Y = 104
/** The customer row the six are joined into. */
export const ROW_Y = 194

/** A sheet of an export: its size, and the four rows it is drawn with, measured from its middle. */
export const SHEET = { w: 44, h: 64, r: 8, rule: -22 } as const
export const SHEET_ROWS = [-10, 0, 10, 20] as const
/** Four exports are tab-separated text in UTF-16, two are CSV: two groups, evenly spaced, with a wider gap between them. */
export const SHEETS = [70, 130, 190, 250, 326, 386].map((x, index) => ({
  x,
  /** The row in this file that belongs to the customer: somewhere else in each. */
  match: [2, 0, 3, 1, 3, 0][index],
  /** Exported on their own, they never quite sat straight. */
  turn: [-3, 2, -2, 3, -2, 2][index],
  /** How long the second cell of each row is, so no two files look alike. */
  cells: [
    [18, 12, 20, 14],
    [14, 20, 10, 18],
    [20, 16, 12, 20],
    [12, 18, 20, 10],
    [16, 10, 18, 14],
    [20, 14, 16, 12],
  ][index],
}))
export const GROUPS = { utf: (SHEETS[0].x + SHEETS[3].x) / 2, csv: (SHEETS[4].x + SHEETS[5].x) / 2 } as const

/** Where a sheet stands once its customer's row lies on the rail. */
export const alignedY = (sheet: number) => KEY_Y - SHEET_ROWS[SHEETS[sheet].match]

/** The row: a slot as wide as the six, a part of it under each file, and a socket at its end for the customer's ID. */
export const ROW = { from: 30, to: 446, h: 28 } as const
export const SEGMENT = { w: 44, h: 16, r: 8 } as const
export const SOCKET = at(ROW.to - ROW.h / 2, ROW_Y)

/** The ball's way: along the rail through all six, down into the row's socket, and out to the map. */
export const RAIL_FROM = 32
export const RAIL_TO = 440
export const RAIL: Curve = [at(RAIL_FROM, KEY_Y), at(RAIL_FROM + (RAIL_TO - RAIL_FROM) / 3, KEY_Y), at(RAIL_TO - (RAIL_TO - RAIL_FROM) / 3, KEY_Y), at(RAIL_TO, KEY_Y)]
export const DROP: Curve = [at(RAIL_TO, KEY_Y), at(447, 140), at(SOCKET.x, 152), SOCKET]
/** Where the customer lands: on the island's east arm. */
export const PIN = at(296, 291)
export const TO_MAP: Curve = [SOCKET, at(SOCKET.x, 258), at(350, 292), PIN]

/**
 * Sulawesi as one filled shape, its coast walked clockwise from the tip of
 * the north arm: the north arm, the narrow neck and the west coast, the south
 * arm, the Gulf of Bone, the south-east arm, the east arm and the Gulf of
 * Tomini. The arms are a little fuller than on a chart so the island reads at
 * the size of a card: the neck, the north arm and the east arm are drawn wider than they are. A drawing of the island, not a survey of it.
 */
const COAST: readonly Point[] = [
  [357, 222], [346, 220], [333, 229], [318, 234], [300, 233], [282, 233], [262, 232], [248, 230],
  [240, 225], [230, 231], [221, 244], [213, 260], [211, 278], [204, 296], [196, 314], [189, 332],
  [190, 347], [202, 357], [209, 368], [207, 386], [205, 398], [209, 408], [222, 411], [234, 404],
  [232, 388], [232, 368], [236, 350], [245, 333], [252, 346], [259, 361], [264, 372], [270, 388],
  [282, 392], [296, 384], [292, 368], [283, 350], [276, 330], [270, 314], [288, 304], [306, 297],
  [316, 287], [307, 278], [290, 279], [272, 282], [256, 288], [244, 300], [236, 296], [232, 282],
  [232, 264], [236, 254], [250, 252], [274, 253], [300, 252], [324, 249], [342, 241], [356, 231],
].map(([x, y]) => at(x, y))

/** A closed, smooth outline through points: each stretch a cubic whose handles follow the neighbours. */
function smooth(points: readonly Point[]): string {
  const get = (index: number) => points[(index + points.length) % points.length]
  const r = (value: number) => Math.round(value * 10) / 10
  const stretches = points.map((point, index) => {
    const [before, next, after] = [get(index - 1), get(index + 1), get(index + 2)]
    const c1 = at(point.x + (next.x - before.x) / 6, point.y + (next.y - before.y) / 6)
    const c2 = at(next.x - (after.x - point.x) / 6, next.y - (after.y - point.y) / 6)
    return `C${r(c1.x)} ${r(c1.y)} ${r(c2.x)} ${r(c2.y)} ${r(next.x)} ${r(next.y)}`
  })
  return `M${points[0].x} ${points[0].y}${stretches.join('')}Z`
}
export const ISLAND = smooth(COAST)
/** Far enough from PIN that a circle this size round it covers the whole island. */
export const ISLAND_REACH = 160

/** Customers on the map: plain dots, no place in particular. The one the ball brings is PIN. */
export const DOTS = [at(336, 236), at(300, 243), at(262, 242), at(222, 268), at(214, 320), at(252, 318), at(220, 388), at(278, 372)] as const

/** Where the names are set: above the two groups, under the files, beside the row's left end, beside the island. */
export const NAMES = {
  utf: at(GROUPS.utf, 30),
  csv: at(GROUPS.csv, 30),
  key: at(VIEW.w / 2, 166),
  view: at(108, 244),
  map: at(110, 360),
} as const
