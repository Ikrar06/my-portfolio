import { at, type Curve, type Point } from '@/lib/scene/curve'

/**
 * Where everything in the cafe's scene stands, in the drawing's own units.
 * One database in the middle; above it the two screens that watch an order,
 * the guest's phone and the owner's dashboard; below it the staff tablet in
 * its four roles. Every track runs from the database, and no screen has a
 * line to another: they only ever meet in the database.
 */
export const VIEW = { w: 500, h: 450 } as const
export const DB = at(250, 226)
export const DB_SIZE = { w: 116, h: 76, r: 22 } as const

export type Kind = 'phone' | 'laptop' | 'tablet'
export const SHAPE = {
  phone: { w: 50, h: 86, r: 11 },
  laptop: { w: 112, h: 70, r: 11 },
  tablet: { w: 86, h: 58, r: 11 },
} as const
/** The dashboard stands on a base this far below its screen and this much wider on each side. */
export const BASE = { gap: 1, h: 7, over: 10 } as const

const TABLETS = [85, 195, 305, 415] as const
const TABLET_Y = 358
/** 0 the guest's phone, 1 the owner's dashboard, 2 to 5 the staff tablet as cashier, kitchen, waiter and stock. */
export const SCREENS: readonly (Point & { kind: Kind })[] = [
  { kind: 'phone', ...at(140, 100) },
  // Its top in line with the phone's, so their two names stand on one line.
  { kind: 'laptop', ...at(356, 100 - (SHAPE.phone.h - SHAPE.laptop.h) / 2) },
  ...TABLETS.map((x) => ({ kind: 'tablet' as const, ...at(x, TABLET_Y) })),
]
export const PHONE = 0
export const STOCK = 5
/** The tablets the order is taken to, in its order: cashier, kitchen, waiter. */
export const STATIONS = [2, 3, 4] as const
/** The screens that show where the order is. */
export const WATCHERS = [0, 1, 2, 3, 4] as const
/** Steps of an order: placed, verified by the cashier, cooked, served. */
export const STEPS = 4

/** The QR code on the phone, from the phone's middle. */
export const QR_Y = -14
/** On a station's screen, from its middle: the round place the order docks in, and the sign of its role beside it. */
export const DOCK = at(-19, -5)
export const DOCK_R = 13
export const ROLE = at(19, -5)

/** Where a track ends: on the phone's QR code, in the dashboard's middle, in a station's dock, in the stock tablet's middle. */
export const ENDS: readonly Point[] = SCREENS.map(({ kind, x, y }, screen) =>
  kind === 'phone' ? at(x, y + QR_Y) : (STATIONS as readonly number[]).includes(screen) ? at(x + DOCK.x, y + DOCK.y) : at(x, y),
)

/** From the database's middle to each screen; the database and the screens are drawn over their ends. */
export const TRACKS: readonly Curve[] = ENDS.map((end, screen) =>
  screen < 2 ? [DB, at(DB.x, DB.y - 66), at(end.x, end.y + 70), end] : [DB, at(DB.x, DB.y + 62), at(end.x, end.y - 62), end],
)
export const reverse = ([a, b, c, d]: Curve): Curve => [d, c, b, a]

/** The row of status lights on each kind of screen, from its middle. */
const PIPS = {
  phone: { x: -13.5, y: 30, gap: 9, r: 3.1 },
  laptop: { x: -36, y: 19, gap: 11, r: 3.4 },
  tablet: { x: -24, y: 19, gap: 16, r: 3.4 },
} as const
export const pipOf = (kind: Kind, step: number) => ({ x: PIPS[kind].x + step * PIPS[kind].gap, y: PIPS[kind].y, r: PIPS[kind].r })

/** Ingredients on the stock tablet: neutral bars, how full they stand and how full after one order. */
export const BARS = [
  { x: -19.5, h: 30, after: 0.62 },
  { x: -4.5, h: 23, after: 0.48 },
  { x: 10.5, h: 27, after: 0.7 },
] as const
export const BAR = { w: 9, bottom: 16 } as const

/** The check of a finished order, inside the phone under its QR code and at the end of the dashboard's lights. */
export const CHECKS = [at(0, 13), at(14, 19)] as const
export const CHECK_R = 8
