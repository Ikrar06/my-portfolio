import { sceneTiming } from '@/lib/motion/tokens'
import { headingOn, pointOn } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'
import { flightOf, PUSH, READINGS } from '@/components/scene/studies/smartfarm-tonasa/layout'

/**
 * The story of Smartfarm Tonasa's scene as a function of time. The probe in
 * the melon's tank sends its readings up to the worker one at a time, and the
 * solution weakens as they come; from the first few the worker learns the
 * healthy range; from the last it forecasts when the line will cross the floor
 * of that range; the recommendation to refill goes to the manager's phone with
 * its reason, the manager says yes, and the tank is full again. The way from
 * the worker straight to the tank stays as it was drawn. Nothing here touches
 * the page.
 */
const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const STAND = { tank: 0.15, melon: 0.35, panel: 0.25, phone: 0.5, map: 0.7, names: 0.9 }
const READ = { first: 1.2, each: 0.5, lasts: 0.65 }
const BAND = { lasts: 0.6 }
const FORECAST = { from: 0, lasts: 0.8 }
const BALL = { roll: 0.75 }
const NOTE = { lasts: 0.35, line: 0.2 }
const PRESS = 0.95
const REFILL = { after: 0.3, lasts: 1.1 }
/** How much a reading takes from the solution, in strength and in height. */
const DRAW = { strength: 0.085, level: 0.022 }

/** When reading `index` leaves the node and when it lands on the chart. */
export const leaves = (index: number) => READ.first + index * READ.each
export const landed = (index: number) => leaves(index) + READ.lasts
const LAST = landed(READINGS.length - 1)
const LEARN = landed(3)
const FORECASTS = LAST + 0.2 + FORECAST.from
const CROSSED = FORECASTS + FORECAST.lasts * 0.7
const BORN = FORECASTS + FORECAST.lasts + 0.15
const ROLLS = BORN + 0.25
/** When the recommendation reaches the phone. */
export const arrived = ROLLS + BALL.roll
const PRESSED = arrived + PRESS
const REFILLS = PRESSED + REFILL.after
const END = REFILLS + REFILL.lasts + 0.2
/** The full tank and the answer are looked at a little before the engine's rest. */
const LOOK = 0.8

export const LOOP = END + LOOK + rest + recede
/** A moment in the rest: every reading in, the range learned, the refill forecast, advised, agreed and done. */
export const STILL = END + (LOOK + rest) / 2

const fade = (t: number, start: number, lasts = 0.3) => easeOut(along(t, start, lasts))

function standing(t: number): Parts {
  const melon = plop(t, STAND.melon)
  const settled = give(t, REFILLS + REFILL.lasts)
  return {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    tank: { transform: size(1, plop(t, STAND.tank, 0.45)), opacity: popped(plop(t, STAND.tank, 0.45)) },
    melon: { transform: `${move(0, bob(t, sceneTiming.bob.near, 3.4))} ${size(melon * (1 + settled * 0.06), melon * (1 - settled * 0.08))}`, opacity: popped(melon) },
    // The chart is the width of the drawing, so it grows into place without passing its size.
    panel: { transform: size(mix(0.9, 1, fade(t, STAND.panel, 0.5))), opacity: fade(t, STAND.panel, 0.3) },
    // Near the edge of the drawing, so it too grows into place without passing its size.
    phone: { transform: size(mix(0.85, 1, fade(t, STAND.phone, 0.5))), opacity: fade(t, STAND.phone, 0.3) },
    map: { opacity: fade(t, STAND.map, 0.4) },
    'name-tds': { transform: `translate(0px, -50%) translate(${n(-6 * (1 - fade(t, STAND.names)))}px, 0px)`, opacity: fade(t, STAND.names) },
    'name-push': { transform: `translate(0px, -50%) translate(${n(6 * (1 - fade(t, STAND.names + 0.1)))}px, 0px)`, opacity: fade(t, STAND.names + 0.1) },
  }
}

/** The tank: weaker with each reading taken, full again once refilled. */
function solution(t: number): Parts {
  const taken = READINGS.reduce((sum, _, index) => sum + easeOut(along(t, landed(index), 0.4)), 0)
  const refilled = easeInOut(along(t, REFILLS, REFILL.lasts))
  return {
    nutrient: { opacity: mix(1 - DRAW.strength * taken, 1, refilled) },
    level: { transform: size(1, mix(1 - DRAW.level * taken, 1, refilled)) },
  }
}

/** Each reading as a dot that leaves the node, flies up the wire and stays where it lands. */
function readings(t: number): Parts {
  const parts: Parts = {}
  READINGS.forEach((_, index) => {
    const share = easeInOut(along(t, leaves(index), READ.lasts))
    const place = pointOn(flightOf(index), share)
    const born = plop(t, leaves(index) - 0.15, 0.3)
    const hit = give(t, landed(index))
    parts[`reading-${index}`] = { transform: `${move(place.x, place.y)} ${size(born * (1 + hit * 0.25))}`, opacity: popped(born) }
  })
  return parts
}

/** The worker's work on the chart: the range it learns, the forecast and where it crosses the floor. */
function worker(t: number): Parts {
  const learnt = swing(along(t, LEARN, BAND.lasts))
  const drawn = easeInOut(along(t, FORECASTS, FORECAST.lasts))
  const crossing = plop(t, CROSSED)
  const refill = plop(t, CROSSED + 0.2)
  return {
    band: { transform: size(1, learnt) },
    'name-band': { transform: `translate(0px, ${n(6 * (1 - fade(t, LEARN + 0.3)))}px)`, opacity: fade(t, LEARN + 0.3) },
    forecast: { dash: Math.round((1 - drawn) * 1000) / 1000 },
    // The range of the forecast's uncertainty opens once its middle line is on its way; a dotted line is faded in, never stretched.
    fan: { transform: size(mix(0.7, 1, fade(t, FORECASTS + 0.3, 0.5))), opacity: fade(t, FORECASTS + 0.3, 0.4) },
    crossing: { transform: size(crossing), opacity: popped(crossing) },
    refill: { transform: `scale(${n(refill)})`, opacity: popped(refill) },
  }
}

/** The recommendation as the ball, from the crossing into the notification. */
function ball(t: number): Parts {
  const share = along(t, ROLLS, BALL.roll)
  const born = plop(t, BORN, 0.3)
  const gone = along(t, arrived - 0.08, 0.12)
  const place = pointOn(PUSH, swing(share))
  const stretch = 0.2 * Math.sin(Math.PI * share)
  return {
    ball: { transform: `${move(place.x, place.y)} ${size(born * (1 - gone))}`, opacity: popped(born) * (1 - gone) },
    'ball-body': { transform: `${turn(headingOn(PUSH, Math.max(0.001, swing(share))) - 90)} ${size(1 / (1 + stretch), 1 + stretch)}` },
  }
}

/** The phone lights, the advice and its reason come in, and the manager presses yes. */
function phone(t: number): Parts {
  const note = easeOut(along(t, arrived, NOTE.lasts))
  const got = give(t, arrived)
  const pressed = give(t, PRESSED)
  return {
    'phone-lit': { transform: size(1 + got * 0.04, 1 - got * 0.05), opacity: fade(t, arrived, 0.25) },
    note: { transform: move(0, -14 * (1 - note)), opacity: note },
    'bar-0': { transform: `scaleX(${n(swing(along(t, arrived + NOTE.lasts, 0.3)))})` },
    'bar-1': { transform: `scaleX(${n(swing(along(t, arrived + NOTE.lasts + NOTE.line, 0.3)))})` },
    // The whole button gives under the press, so the fill always covers the ring it fills.
    button: { transform: size(plop(t, arrived + 0.4) * (1 - pressed * 0.08)), opacity: popped(plop(t, arrived + 0.4)) },
    press: { opacity: fade(t, PRESSED, 0.15) },
    tick: { dash: Math.round((1 - easeOut(along(t, PRESSED + 0.05, 0.3))) * 1000) / 1000 },
  }
}

/** Everything the scene writes at `time` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  return rounded({ ...standing(t), ...solution(t), ...readings(t), ...worker(t), ...ball(t), ...phone(t) })
}
