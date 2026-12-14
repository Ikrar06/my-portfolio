import { WORDS } from '@/components/scene/studies/chatbot-pustu/copy'
import { sceneTiming } from '@/lib/motion/tokens'
import { at, headingOn, pointOn, type Curve } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The story of Chatbot PUSTU's scene as a function of time. The interview has
 * reached the patient's symptoms; the patient answers in one message; each
 * part of it is recognised for what it is, and goes, out of its order in the
 * sentence, into its own field of the record; the four stages those fields
 * belong to light up at once, and the interview moves on past all four. Nothing
 * here touches the page.
 */
/** As wide for its height as the card of the study's header, with a margin of a twentieth on every side. */
export const VIEW = { w: 400, h: 364 } as const

/** The rows of the message and of the record, side by side. */
export const ROWS = [74, 132, 190, 248] as const
/** One radius for every box of the drawing. */
export const RADIUS = 16
/** The patient's bubble, drawn out of the corner its tail hangs from, at the bottom left. */
export const BUBBLE = { x: 22, y: 278, w: 154, h: 236, tail: 16 } as const
/** Where each part of the message is written. */
export const WORD_X = BUBBLE.x + BUBBLE.w / 2
/** The record: one field to a row, each wide enough for the longest name of a field on one line; its heading sits on the fields' left edge. */
export const SLOT = { x: 299, w: 158, h: 40 } as const
export const RECORD = { x: SLOT.x - SLOT.w / 2, y: ROWS[0] - SLOT.h / 2 - 15 } as const
/** Which field of the record each part of the message fills: symptom, severity, duration, location. */
export const FIELDS = [0, 3, 1, 2] as const

/** The interview: its stages in a line, the one it is at, and the one it moves on to. */
export const STAGES = 14
export const CURRENT = 3
export const NEXT = CURRENT + FIELDS.length
const LINE = { from: 44, to: 356, y: 318 }
export const stageX = (stage: number) => mix(LINE.from, LINE.to, stage / (STAGES - 1))
export const STAGE_Y = LINE.y

/**
 * From behind each part of the message, across the gap, to just short of its
 * field: it leaves level and arrives level, so it meets the field square on and
 * passes clear of the words on the rows it crosses.
 */
const INTO = SLOT.x - SLOT.w / 2 - 12
const BEND = { out: 198, in: 180 }
export const TRACKS: readonly Curve[] = WORDS.map((_, word) => {
  const [from, to] = [ROWS[word], ROWS[FIELDS[word]]]
  return [at(WORD_X, from), at(BEND.out, from), at(BEND.in, to), at(INTO, to)]
})

/**
 * The place on a track that lies a share of its length along it. A trail is
 * drawn by length and a curve is walked by its parameter, which run apart on an
 * S like these; walking by length keeps the ball at the head of its trail.
 */
const SAMPLES = 120
const LENGTHS = TRACKS.map((track) => {
  const points = Array.from({ length: SAMPLES + 1 }, (_, index) => pointOn(track, index / SAMPLES))
  const sums = points.reduce<number[]>((acc, point, index) => [...acc, index ? acc[index - 1] + Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y) : 0], [])
  return sums.map((sum) => sum / sums[SAMPLES])
})
export function byLength(word: number, share: number): number {
  const sums = LENGTHS[word]
  const next = sums.findIndex((sum) => sum >= share)
  if (next <= 0) return 0
  const [from, to] = [sums[next - 1], sums[next]]
  return (next - 1 + (share - from) / (to - from || 1)) / SAMPLES
}

const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const SET = { slots: 0.2, dots: 0.3, each: 0.06, pointer: 0.8 }
const BUBBLE_AT = 1.0
const TYPE = { first: 1.35, each: 0.3, lasts: 0.3 }
const SCAN = { from: 2.9, lasts: 1.0, top: 50, bottom: 270 }
const SEND = { first: 4.5, each: 0.12 }
const ROLL = 0.85
const SKIP = { from: 6.15, lasts: 0.75 }
const END = SKIP.from + SKIP.lasts
/** The record full and the interview moved on is what the round was for, so it is looked at a while. */
const LOOK = 2.0

export const ROUND = END + LOOK + rest + recede
/** A moment in the rest: every field filled, the interview past them. */
export const STILL = END + (LOOK + rest) / 2

/** When a part of the message leaves for its field, and when it gets there. */
export const leaves = (word: number) => SEND.first + word * SEND.each
export const arrives = (word: number) => leaves(word) + ROLL
/** When the scan, going down the message, reaches a row of it. */
const tagged = (word: number) => SCAN.from + SCAN.lasts * ((ROWS[word] - SCAN.top) / (SCAN.bottom - SCAN.top))
/** The part of the message that fills a field. */
const wordOf = (field: number) => FIELDS.indexOf(field as (typeof FIELDS)[number])

/** A ball on its way down a track: born behind its word, stretched by its speed, gone into its field. */
function rolling(parts: Parts, word: number, t: number) {
  const track = TRACKS[word]
  const share = along(t, leaves(word), ROLL)
  const born = plop(t, leaves(word) - 0.1, 0.3)
  const gone = along(t, arrives(word) - 0.1, 0.12)
  // Small enough to hide behind its word when it is born, whole once it is out in the open.
  const out = mix(0.66, 1, easeOut(along(share, 0, 0.3)))
  const walked = byLength(word, swing(share))
  const place = pointOn(track, walked)
  const stretch = 0.2 * Math.sin(Math.PI * share)
  parts[`trail-${word}`] = { dash: Math.round((1 - swing(share)) * 1000) / 1000 }
  parts[`ball-${word}`] = { transform: `${move(place.x, place.y)} ${size(born * out * (1 - gone))}`, opacity: popped(born) * (1 - gone) }
  parts[`ball-body-${word}`] = { transform: `${turn(headingOn(track, walked) - 90)} ${size(1 / (1 + stretch), 1 + stretch)}` }
}

function message(parts: Parts, t: number) {
  const grown = plop(t, BUBBLE_AT)
  parts.bubble = { transform: `${move(BUBBLE.x, BUBBLE.y)} ${size(grown)}`, opacity: popped(grown) }
  const scanning = along(t, SCAN.from, SCAN.lasts)
  parts.scan = { transform: move(WORD_X, mix(SCAN.top, SCAN.bottom, easeInOut(scanning))), opacity: Math.min(1, Math.sin(Math.PI * scanning) * 4) }
  WORDS.forEach((_, word) => {
    const typed = easeOut(along(t, TYPE.first + word * TYPE.each, TYPE.lasts))
    parts[`word-${word}`] = { transform: `translate(-50%, -50%) translate(0px, ${n(6 * (1 - typed))}px)`, opacity: typed }
    const tag = plop(t, tagged(word), 0.4)
    const sent = give(t, leaves(word))
    parts[`tag-${word}`] = { transform: `translate(-50%, -50%) scale(${n(tag * (1 + sent * 0.05))})`, opacity: popped(tag) }
    rolling(parts, word, t)
  })
}

function record(parts: Parts, t: number) {
  parts.record = { opacity: easeOut(along(t, SET.slots + 0.3, 0.3)) }
  ROWS.forEach((y, field) => {
    const landed = arrives(wordOf(field))
    const stands = plop(t, SET.slots + field * SET.each)
    const hit = give(t, landed)
    parts[`slot-${field}`] = { transform: `${move(SLOT.x, y)} ${size(stands * (1 + hit * 0.05), stands * (1 - hit * 0.12))}`, opacity: popped(stands) }
    parts[`name-${field}`] = { transform: 'translate(-50%, -50%)', opacity: easeOut(along(t, SET.slots + 0.2 + field * SET.each, 0.3)) }
    const filled = easeOut(along(t, landed - 0.04, 0.25))
    parts[`filled-${field}`] = { opacity: filled }
    parts[`filled-name-${field}`] = { transform: 'translate(-50%, -50%)', opacity: filled }
  })
}

/** When a stage of the interview was done: before the round for the first ones, when its field is filled for the four. */
const doneAt = (stage: number) => (stage < CURRENT ? SET.dots + stage * 0.03 : stage < NEXT ? arrives(wordOf(stage - CURRENT)) : Infinity)

function interview(parts: Parts, t: number) {
  for (let stage = 0; stage < STAGES; stage += 1) {
    const stands = plop(t, SET.dots + stage * 0.03)
    const hit = stage >= CURRENT ? give(t, doneAt(stage)) : 0
    parts[`stage-${stage}`] = { transform: `${move(stageX(stage), STAGE_Y)} ${size(stands * (1 + hit * 0.25))}`, opacity: popped(stands) }
    parts[`stage-lit-${stage}`] = { opacity: stage < CURRENT ? popped(stands) : easeOut(along(t, doneAt(stage) - 0.04, 0.25)) }
  }
  const there = plop(t, SET.pointer)
  const moved = swing(along(t, SKIP.from, SKIP.lasts))
  // It waits on the stage it is at, just breathing, until the record is full.
  const waiting = moved > 0 ? 0 : bob(t, sceneTiming.bob.near, 2.2)
  parts.pointer = { transform: `${move(mix(stageX(CURRENT), stageX(NEXT), moved), STAGE_Y + waiting)} ${size(there)}`, opacity: popped(there) }
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % ROUND
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, ROUND - recede, recede - 0.05))) },
  }
  message(parts, t)
  record(parts, t)
  interview(parts, t)
  return rounded(parts)
}
