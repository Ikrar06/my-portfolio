import { sceneTiming } from '@/lib/motion/tokens'
import { at, headingOn, pointOn, type Curve, type Point } from '@/lib/scene/curve'
import { ems, move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, easeExit, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The story of the financial news scene as a function of time. One headline
 * names two entities, Gold and Silver, and feels differently about each. It
 * is read twice: each time one entity is lit in it and paired with the sentence as the
 * model's input, a ball carries that pair down through RoBERTa-base, and the
 * three-class head sends it to its own bin. The same sentence ends with Gold
 * in positive and Silver in negative, and neutral left empty. Nothing here
 * touches the page.
 */
export const VIEW = { w: 500, h: 460 } as const
/** The middle of the drawing, down which the headline, the input and the model stand. */
const MID = VIEW.w / 2

/** Where the headline's top edge stands, and the middle of the input row under it. */
export const HEADLINE_TOP = 26
export const INPUT_Y = 158
/** The model: a block with three layers and the three sockets of its head; its name stands beside it, on the left. */
export const MODEL = { x: MID - 80, y: 204, w: 160, h: 72, r: 16 } as const
export const MODEL_CENTER = at(MODEL.x + MODEL.w / 2, MODEL.y + MODEL.h / 2)
/** The right edge of the model's name, clear of the block. */
export const NAME_END = MODEL.x - 14
export const LAYERS = [{ y: 216 }, { y: 228 }, { y: 240 }] as const
export const LAYER = { x: MID - 56, w: 112, h: 6 } as const
/** Negative, neutral, positive: the head's sockets and the bins under them, in the study's order. */
export const HEADS = [-40, 0, 40].map((x) => at(MID + x, 260))
export const BINS = [-160, 0, 160].map((x) => at(MID + x, 350))
/** A bin's cup, drawn round its middle: its mouth, how deep it is, and where a ball comes to rest in it. */
export const CUP = { half: 26, mouth: -14, rest: 10 } as const
/** How far under a bin's middle its name and the entity that landed in it stand. */
export const LABEL = { name: 40, entity: 66 } as const

const BOTTOM = MODEL.y + MODEL.h
export const FEED: Curve = [at(MID, 184), at(MID, 190), at(MID, 197), at(MID, MODEL.y)]
/** From a socket of the head to the mouth of its bin; the ball drops the rest of the way. */
export const OUT: readonly Curve[] = HEADS.map((head, index) => [at(head.x, BOTTOM), at(head.x, BOTTOM + 34), at(BINS[index].x, BINS[index].y + CUP.mouth - 40), at(BINS[index].x, BINS[index].y + CUP.mouth - 6)])

/** Each pass: the entity read (by its index in copy.ts) and the class the model gives it. */
export const PASSES = [
  { entity: 0, sentiment: 2 },
  { entity: 1, sentiment: 0 },
] as const

const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const HEADLINE = 0.15
const MAP = 0.55
const STAND = { model: 0.6, bins: 0.8, each: 0.1, names: 1.15 }
const FIRST = 1.7
const EACH = 3.0
const LOOK = 1.2
/** When, within a pass, the entity is lit, the ball is born, goes in, comes out and lands. */
const STEP = { slot: 0.15, born: 0.55, rolls: 0.75, enters: 1.2, exits: 1.9, lands: 2.65 }
/** The last stretch, from the mouth of the bin to its floor. */
const DROP = 0.2

export const pass = (index: number) => {
  const starts = FIRST + index * EACH
  return { starts, born: starts + STEP.born, enters: starts + STEP.enters, exits: starts + STEP.exits, lands: starts + STEP.lands }
}
const LAST = pass(PASSES.length - 1)
/** Once the last entity has landed, the first is marked in the headline again: both have been read. */
const RELIGHT = LAST.lands + 0.3
const END = LAST.lands + 0.1 + sceneTiming.plop

export const LOOP = END + LOOK + rest + recede
/** A moment in the rest: both entities read, each in its own bin. */
export const STILL = END + (LOOK + rest) / 2

const up = (t: number, start: number, lasts = 0.25) => easeOut(along(t, start, lasts))
const fixed = (value: number) => Math.round(value * 1000) / 1000

/** Where a pass's ball is and which way it runs: down the feed, through the model unseen, down to its bin. */
function placeOf(t: number, index: number): { place: Point; heading: number; share: number } {
  const { born, enters, exits, lands } = pass(index)
  const out = OUT[PASSES[index].sentiment]
  if (t < enters) {
    const share = swing(along(t, born + STEP.rolls - STEP.born, enters - born - (STEP.rolls - STEP.born)))
    return { place: pointOn(FEED, share), heading: 90, share }
  }
  if (t < exits) {
    const share = along(t, enters, exits - enters)
    const [from, to] = [FEED[3], out[0]]
    return { place: at(mix(from.x, to.x, share), mix(from.y, to.y, share)), heading: (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI, share }
  }
  if (t < lands - DROP) {
    const share = swing(along(t, exits, lands - DROP - exits))
    return { place: pointOn(out, share), heading: headingOn(out, share), share }
  }
  const fall = along(t, lands - DROP, DROP) ** 2
  const bin = BINS[PASSES[index].sentiment]
  return { place: at(bin.x, mix(out[3].y, bin.y + CUP.rest, fall)), heading: 90, share: 1 }
}

function ball(parts: Parts, t: number, index: number) {
  const { born, enters, exits, lands } = pass(index)
  const { place, heading, share } = placeOf(t, index)
  const grown = plop(t, born, 0.35)
  const landed = give(t, lands)
  const rolling = (t > born + 0.2 && t < enters) || (t > exits && t < lands)
  const stretch = rolling ? 0.18 * Math.sin(Math.PI * share) : 0
  parts[`ball-${index}`] = { transform: `${move(place.x, place.y)} ${size(grown * (1 + landed * 0.1), grown * (1 - landed * 0.12))}`, opacity: popped(grown) }
  parts[`ball-body-${index}`] = { transform: `${turn(heading - 90)} ${size(1 / (1 + stretch), 1 + stretch)}` }
  parts[`trail-in-${index}`] = { dash: fixed(1 - (t < enters ? share : 1)) }
  parts[`trail-out-${index}`] = { dash: fixed(1 - (t < exits ? 0 : share)) }
}

/** What the headline and the input row show: which entity is lit, and which one stands in the input's slot. */
function reading(parts: Parts, t: number) {
  const [first, second] = [pass(0), pass(1)]
  const marked = up(t, first.starts) * (1 - up(t, second.starts)) + up(t, RELIGHT, 0.3)
  parts.headline = { transform: `translate(-50%, 0px) scale(${n(plop(t, HEADLINE))})`, opacity: popped(plop(t, HEADLINE)) }
  parts['mark-0'] = { opacity: marked }
  parts['mark-1'] = { opacity: up(t, second.starts) }
  const row = plop(t, first.starts + 0.05)
  parts.input = { transform: `translate(-50%, -50%) scale(${n(row)})`, opacity: popped(row) }
  const leaving = easeExit(along(t, second.starts, 0.25))
  const firstIn = up(t, first.starts + STEP.slot)
  parts['slot-0'] = { transform: ems(0, 0.5 * (1 - firstIn) - 0.5 * leaving), opacity: firstIn * (1 - leaving) }
  const secondIn = up(t, second.starts + STEP.slot)
  parts['slot-1'] = { transform: ems(0, 0.5 * (1 - secondIn)), opacity: secondIn }
}

/** The model stands up, gives a little as a ball goes in, and lights its layers one after another while the ball is inside. */
function model(parts: Parts, t: number) {
  const stirred = PASSES.reduce((sum, _, index) => sum + give(t, pass(index).enters), 0)
  const stands = plop(t, STAND.model)
  parts.model = { transform: `${move(MODEL_CENTER.x, MODEL_CENTER.y)} ${size(stands * (1 + stirred * 0.03), stands * (1 - stirred * 0.03))}`, opacity: popped(stands) }
  parts['name-model'] = { transform: `translate(0px, -50%) scale(${n(stands)})`, opacity: popped(stands) }
  LAYERS.forEach((_, layer) => {
    const lit = PASSES.map((__, index) => {
      const { enters, exits } = pass(index)
      return up(t, enters + 0.05 + layer * 0.16, 0.15) * (1 - up(t, exits + 0.25, 0.35))
    })
    parts[`layer-${layer}`] = { opacity: Math.max(...lit) }
  })
}

/** The head's sockets and the bins: each lights only for a pass that was given its class. */
function head(parts: Parts, t: number) {
  BINS.forEach((_, sentiment) => {
    const mine = PASSES.map((p, index) => ({ ...p, ...pass(index) })).filter((p) => p.sentiment === sentiment)
    const hit = mine.reduce((sum, { lands }) => sum + give(t, lands), 0)
    const stands = plop(t, STAND.bins + sentiment * STAND.each)
    parts[`bin-${sentiment}`] = { transform: `${move(BINS[sentiment].x, BINS[sentiment].y)} ${size(stands * (1 + hit * 0.06), stands * (1 - hit * 0.08))}`, opacity: popped(stands) }
    parts[`bin-lit-${sentiment}`] = { opacity: Math.max(0, ...mine.map(({ lands }) => up(t, lands))) }
    parts[`head-${sentiment}`] = { opacity: Math.max(0, ...mine.map(({ exits }) => up(t, exits - 0.2, 0.2))) }
    const named = up(t, STAND.names + sentiment * 0.08, 0.3)
    parts[`class-${sentiment}`] = { transform: `translate(-50%, ${n(6 * (1 - named))}px)`, opacity: named }
  })
  PASSES.forEach((_, index) => {
    const chip = plop(t, pass(index).lands + 0.1)
    parts[`entity-${index}`] = { transform: `translate(-50%, 0px) scale(${n(chip)})`, opacity: popped(chip) }
  })
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const parts: Parts = {
    stage: { opacity: up(t, 0, 0.25) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    map: { opacity: up(t, MAP, 0.4) },
  }
  reading(parts, t)
  model(parts, t)
  head(parts, t)
  PASSES.forEach((_, index) => ball(parts, t, index))
  return rounded(parts)
}
