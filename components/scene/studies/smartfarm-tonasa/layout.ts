import { at, type Curve } from '@/lib/scene/curve'

/**
 * Where everything in Smartfarm Tonasa's scene stands, in the drawing's own
 * units. Three places: the worker's chart across the top, where the readings
 * land, the healthy range is learned and the refill is forecast; the melon's
 * tank at the foot on the left, with the TDS probe of the sensor node in its
 * solution; and the manager's phone at the foot on the right, where the
 * recommendation arrives. A fourth way, from the worker straight back to the
 * tank, is drawn and never taken. Every side keeps the same margin.
 */
export const VIEW = { w: 440, h: 400 } as const
export const MARGIN = 24
/** One radius for every large shape, one for everything inside them. */
export const RADIUS = { outer: 18, inner: 10 } as const

/** The worker's chart, the width of the drawing. */
export const PANEL = { x: MARGIN, y: MARGIN, w: VIEW.w - MARGIN * 2, h: 156, r: RADIUS.outer } as const
/** The name of the range, set in the panel's top left corner, above the range with air between. */
export const LABEL = at(PANEL.x + 20, PANEL.y + 16)
/** The healthy range as it is once learned: a quiet stripe across the plot, with open plot above it for the label and below it for the forecast. */
export const BAND = { x: PANEL.x + 20, w: PANEL.w - 40, mid: 98, half: 22, r: RADIUS.inner } as const
export const FLOOR = BAND.mid + BAND.half

/** Readings as neutral dots, falling slowly inside the range; no values are written. */
const READING_Y = [85, 91, 88, 96, 100, 105, 110] as const
export const READINGS = READING_Y.map((y, index) => at(70 + index * 30, y))
const LAST = READINGS[READINGS.length - 1]

/** The forecast: a middle line from the last reading and the range of its uncertainty, all ending inside the panel. */
export const FORECAST = { from: LAST, to: at(370, 146), spread: 12 } as const
const slope = (FORECAST.to.y - FORECAST.from.y) / (FORECAST.to.x - FORECAST.from.x)
/** Where the middle line crosses the floor of the range: when the solution will need refilling. */
export const CROSSING = at(Math.round(LAST.x + (FLOOR - LAST.y) / slope), FLOOR)
/** The forecast's word stands below the floor, to the left of the crossing and clear of the fan; this is its top right corner. */
export const CHIP = at(CROSSING.x - 16, FLOOR + 12)

/** The tank, its window onto the solution, and how high the solution stands in it when full. */
export const TANK = { x: MARGIN, y: 276, w: 176, h: VIEW.h - MARGIN - 276, r: RADIUS.outer } as const
export const WINDOW = { x: TANK.x + 10, y: TANK.y + 10, w: TANK.w - 20, h: TANK.h - 20, r: RADIUS.inner } as const
export const SOLUTION = 70
export const MELON = { ...at(112, 236), r: 22 } as const
/** The sensor node on the lid and its probe down into the solution. */
export const NODE = { x: 176, y: TANK.y - 9 } as const
export const PROBE = { top: TANK.y, tip: 352 } as const
/** The probe's name, beside its tip and outside the tank. */
export const TDS_AT = at(TANK.x + TANK.w + 12, PROBE.tip - 12)

/** The phone, its screen, the notification on it and the button the manager presses. */
export const PHONE = { x: VIEW.w - MARGIN - 100, y: 214, w: 100, h: VIEW.h - MARGIN - 214, r: RADIUS.outer } as const
export const SCREEN = { x: PHONE.x + 8, y: PHONE.y + 12, w: PHONE.w - 16, h: PHONE.h - 24, r: RADIUS.inner } as const
export const NOTE = { x: SCREEN.x + 6, y: SCREEN.y + 8, w: SCREEN.w - 12, h: 42, r: RADIUS.inner } as const
export const BUTTON = { ...at(PHONE.x + PHONE.w / 2, SCREEN.y + SCREEN.h - 30), r: 18 } as const

const PHONE_MIDDLE = PHONE.x + PHONE.w / 2
const BOTTOM = PANEL.y + PANEL.h
/** The name of the way to the phone: in the gap between the chart and the phone, its right end left of the way. */
export const PUSH_AT = at(PHONE_MIDDLE - 48, (BOTTOM + PHONE.y) / 2)

/** The wire from the sensor node up to the chart, and the way to the phone. */
export const WIRE: Curve = [at(NODE.x, NODE.y - 9), at(NODE.x, 230), at(NODE.x, 210), at(NODE.x, BOTTOM)]
export const HOP: Curve = [at(PHONE_MIDDLE, BOTTOM), at(PHONE_MIDDLE, BOTTOM + 10), at(PHONE_MIDDLE, PHONE.y - 10), at(PHONE_MIDDLE, PHONE.y)]
/** A reading's way from the node to its place on the chart. */
export const flightOf = (reading: number): Curve => {
  const to = READINGS[reading]
  return [at(NODE.x, NODE.y - 9), at(NODE.x, 150), at(to.x, to.y + 60), to]
}
/** The recommendation's way from the crossing into the notification: down out of the fan first, then under it to the way to the phone. */
export const PUSH: Curve = [CROSSING, at(CROSSING.x, BOTTOM + 5), at(PHONE_MIDDLE, BOTTOM - 20), at(PHONE_MIDDLE, NOTE.y + NOTE.h / 2)]
/** Automatic action, left out on purpose: from the chart down to a tap on the tank, never lit. */
export const SPUR = { x: PANEL.x + 20, from: BOTTOM, to: TANK.y - 14 } as const
