import { FLAG, HOMES, LANES, LINKS, MARK_X, PARAGRAPHS, PLAYHEAD, POINTER, ROWS, TOUCHES, TURNS } from '@/components/scene/studies/sinora/layout'
import { HEARD, heardOf, ridingAt, SLIDE, waveAt } from '@/components/scene/studies/sinora/wave'
import { sceneTiming } from '@/lib/motion/tokens'
import { at, type Curve, type Point, pointOn } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

export { barsAt, HEARD, heardOf, SLIDE } from '@/components/scene/studies/sinora/wave'

/**
 * The story of SINORA's scene as a function of time. A ball listens to a
 * recording that runs past under it; behind it the one wave parts into a line
 * for each speaker, and every turn is typed into the transcript while it is
 * heard. Then the ball drops into the gutter and goes from paragraph to
 * paragraph: each is written and tied to its quote. For the last one it looks
 * and finds none, so the paragraph is flagged and waits for a person. Nothing
 * here touches the page.
 */
const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const SHEET_IN = 0.15
const LABELS = 0.35
/** The ball lets go of the recording as soon as the last of it is heard, and falls into the gutter. */
export const DROP = HEARD
const FALL = 0.42
const LAND = DROP + FALL

/** A paragraph: written, then the ball goes to its quote, stays a moment, and goes on to the next. */
const WRITE = { first: 0.38, second: 0.34, apart: 0.2 }
const TO_QUOTE = { after: 0.52, lasts: 0.44 }
const STAY = 0.16
const TO_NEXT = 0.46
const PARAGRAPH = TO_QUOTE.after + TO_QUOTE.lasts + STAY + TO_NEXT + 0.06

export const written = (paragraph: number) => LAND + 0.08 + paragraph * PARAGRAPH
const goes = (paragraph: number) => written(paragraph) + TO_QUOTE.after
export const touched = (paragraph: number) => goes(paragraph) + TO_QUOTE.lasts
const leaves = (paragraph: number) => touched(paragraph) + STAY

/** The last paragraph: the ball looks for a quote, finds none, and the paragraph waits for a person. */
const LAST = PARAGRAPHS.length - 1
const SEARCH = { from: written(LAST) + 0.6, lasts: 1 }
export const FLAGGED = SEARCH.from + SEARCH.lasts - 0.12
export const asked = FLAGGED + 0.2
const POINTS = { from: asked + 0.45, lasts: 0.6 }
export const PRESS = POINTS.from + POINTS.lasts + 0.14
export const CONFIRMED = PRESS + 0.12
const HOP = { from: CONFIRMED + 0.08, lasts: 0.36, high: 13 }
const END = HOP.from + HOP.lasts + 0.25
/** The finished picture is what the round was for, so it is looked at a little longer than the engine's rest. */
const LOOK = 1.3

export const LOOP = END + LOOK + rest + recede
/** A moment in the rest: heard, written, tied and confirmed. */
export const STILL = END + (LOOK + rest) / 2

const fade = (t: number, from: number, lasts = 0.25) => easeOut(along(t, from, lasts))

/** The ball's ways through the gutter: from a paragraph to its quote, and from there to the next paragraph. */
const wayBetween = (from: Point, to: Point): Curve => {
  const reach = (to.x - from.x) / 2
  return [from, at(from.x + reach, from.y), at(to.x - reach, to.y), to]
}
const TO_QUOTES = LINKS.map((_, link) => wayBetween(HOMES[link], TOUCHES[link]))
const TO_NEXTS = LINKS.map((_, link) => wayBetween(TOUCHES[link], HOMES[link + 1]))

/** Where the ball is in the gutter, once it has landed there. */
function gutterAt(t: number): Point {
  const link = LINKS.findIndex((_, index) => t < written(index + 1))
  if (link >= 0) return t < leaves(link) ? pointOn(TO_QUOTES[link], swing(along(t, goes(link), TO_QUOTE.lasts))) : pointOn(TO_NEXTS[link], swing(along(t, leaves(link), TO_NEXT)))
  const home = HOMES[LAST]
  const leant = 24 * Math.sin(Math.PI * swing(along(t, SEARCH.from, SEARCH.lasts)))
  const hop = along(t, HOP.from, HOP.lasts)
  return at(home.x - leant, home.y - HOP.high * 4 * hop * (1 - hop))
}

/** Where the ball's middle is at `t`. */
export function ballAt(time: number): Point {
  const t = time % LOOP
  if (t <= DROP) return at(PLAYHEAD, ridingAt(t))
  const fallen = along(t, DROP, FALL)
  if (fallen < 1) return at(mix(PLAYHEAD, HOMES[0].x, swing(fallen)), mix(ridingAt(DROP), HOMES[0].y, fallen * fallen))
  return at(gutterAt(t).x, gutterAt(t).y + bob(t - LAND, sceneTiming.bob.near, 3.2) * along(t, LAND, 0.6))
}

/** Where the ball looks, as a shift of its eyes, from each moment on. */
const LOOKS = [
  { from: 0, x: 3, y: 1.5 },
  { from: DROP, x: 0, y: 4 },
  { from: LAND, x: 3.5, y: 0 },
  ...LINKS.flatMap((_, link) => [
    { from: goes(link) - 0.12, x: -4, y: 0 },
    { from: leaves(link), x: 2, y: 3.5 },
    { from: written(link + 1), x: 3.5, y: 0 },
  ]),
  { from: SEARCH.from - 0.12, x: -4, y: 0 },
  { from: SEARCH.from + 0.3, x: -4, y: -3.5 },
  { from: SEARCH.from + 0.62, x: -4, y: 3.5 },
  { from: FLAGGED, x: 3.5, y: 2.5 },
  { from: CONFIRMED, x: 3, y: 0 },
] as const
const BLINKS = [2.1, DROP + 0.1, FLAGGED + 0.35, CONFIRMED + 0.75] as const

function eyesAt(t: number): { x: number; y: number; open: number } {
  const next = LOOKS.findIndex(({ from }) => from > t)
  const now = next < 0 ? LOOKS.length - 1 : Math.max(0, next - 1)
  const share = swing(along(t, LOOKS[now].from, 0.18))
  const before = LOOKS[Math.max(0, now - 1)]
  const shut = BLINKS.reduce((sum, blink) => sum + Math.sin(Math.PI * along(t, blink, 0.17)), 0)
  return { x: mix(before.x, LOOKS[now].x, share), y: mix(before.y, LOOKS[now].y, share), open: 1 - 0.88 * shut }
}

function ballParts(parts: Parts, t: number) {
  const { x, y } = ballAt(t)
  const born = plop(t, 0.12)
  const flat = give(t, LAND) + give(t, HOP.from + HOP.lasts) * 0.7
  const bumped = LINKS.reduce((sum, _, link) => sum + give(t, touched(link)), 0)
  parts.ball = { transform: `${move(x, y)} ${size(born * (1 + flat * 0.12 - bumped * 0.08), born * (1 - flat * 0.16 + bumped * 0.06))}`, opacity: popped(born) }
  const eyes = eyesAt(t)
  parts.eyes = { transform: `${move(x + eyes.x, y + eyes.y)} ${size(born, born * eyes.open)}`, opacity: popped(born) }
}

/** A line of type that is drawn from its start: shown only while any of it is, or its round end would leave a dot. */
const drawnTo = (share: number) => ({ dash: Math.round((1 - share) * 1000) / 1000, opacity: share > 0 ? 1 : 0 })

function heardParts(parts: Parts, t: number) {
  parts.wave = { d: waveAt(t) }
  LANES.forEach((lane, speaker) => {
    const there = plop(t, SLIDE.from + SLIDE.lasts - 0.2 + speaker * 0.08, 0.4)
    parts[`speaker-${speaker}`] = { transform: `${move(MARK_X, lane)} ${size(there)}`, opacity: popped(there) }
  })
  ROWS.forEach((row, index) => {
    const from = heardOf(TURNS[index].from)
    const there = plop(t, from - 0.1, 0.4)
    parts[`mark-${index}`] = { transform: `${move(MARK_X, row.y)} ${size(there)}`, opacity: popped(there) }
    // Typed as it is heard: at the recording's own pace.
    parts[`row-${index}`] = drawnTo(along(t, from, heardOf(TURNS[index].to) - from))
  })
}

/** How much of a tie is drawn: up to where the ball is, and the last bit once it has let go. */
const tiedAt = (t: number, link: number) => 0.86 * swing(along(t, goes(link), TO_QUOTE.lasts)) + 0.14 * easeOut(along(t, touched(link), 0.16))

function writtenParts(parts: Parts, t: number) {
  PARAGRAPHS.forEach((_, index) => {
    const from = written(index)
    const number = plop(t, from - 0.04, 0.4)
    parts[`number-${index}`] = { transform: `translate(-50%, -50%) scale(${n(number)})`, opacity: popped(number) }
    parts[`line-${index}-0`] = drawnTo(easeInOut(along(t, from, WRITE.first)))
    parts[`line-${index}-1`] = drawnTo(easeInOut(along(t, from + WRITE.apart, WRITE.second)))
  })
  LINKS.forEach((_, link) => {
    parts[`link-${link}`] = drawnTo(tiedAt(t, link))
    parts[`quote-${link}`] = drawnTo(easeOut(along(t, touched(link), 0.4)))
  })
}

function askedParts(parts: Parts, t: number) {
  const flagged = fade(t, FLAGGED)
  const settled = easeOut(along(t, CONFIRMED, 0.3))
  parts.flag = { transform: `${move(FLAG.x + FLAG.w / 2, FLAG.y + FLAG.h / 2)} ${size(mix(0.95, 1, flagged))}`, opacity: flagged * (1 - settled) }
  // The button and what it turns into grow into place without passing their size: the frame round them is close on a phone.
  const there = fade(t, asked, 0.3)
  const pressed = Math.sin(Math.PI * along(t, PRESS - 0.06, 0.24))
  const swapped = along(t, PRESS + 0.08, 0.1)
  parts.ask = { transform: `translate(-50%, -50%) scale(${n(mix(0.8, 1, there) * (1 - 0.08 * pressed))})`, opacity: there * (1 - swapped) }
  const confirmed = fade(t, CONFIRMED, 0.3)
  parts.confirmed = { transform: `translate(-50%, -50%) scale(${n(mix(0.92, 1, confirmed))})`, opacity: confirmed }
  parts.check = { dash: Math.round((1 - easeOut(along(t, CONFIRMED + 0.12, 0.25))) * 1000) / 1000 }
  parts.sure = { opacity: settled }
  const come = easeOut(along(t, POINTS.from, POINTS.lasts))
  const gone = easeExit(along(t, CONFIRMED + 0.16, 0.3))
  const { from, press } = POINTER
  parts.pointer = {
    transform: `${move(mix(from.x, press.x, come) + gone * 14, mix(from.y, press.y, come) + gone * 14)} ${size(1 - 0.12 * pressed)}`,
    opacity: along(t, POINTS.from, 0.18) * (1 - gone),
  }
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const label = (from: number) => ({ opacity: fade(t, from, 0.3), transform: `translate(0px, ${n(-6 * (1 - fade(t, from, 0.3)))}px)` })
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    sheet: { opacity: fade(t, SHEET_IN, 0.35) },
    recording: label(LABELS),
    transcript: label(LABELS + 0.1),
    minutes: label(LABELS + 0.2),
  }
  heardParts(parts, t)
  writtenParts(parts, t)
  askedParts(parts, t)
  ballParts(parts, t)
  return rounded(parts)
}
