import { sceneTiming } from '@/lib/motion/tokens'
import { popped, rounded, type Parts } from '@/lib/scene/draw'
import { LAYOUTS, type Layout } from '@/lib/scene/flight'
import { along, clamp, easeExit, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The scene beside the closing band's words: what "Write to me" sets off.
 *
 * A letter plops down and is typed, line by line, the camera close and
 * still on it. A pointer comes and presses Send: the button shrinks under it
 * and springs back out past its size, and on the way up the letter leaves it
 * as a paper plane, away in one long curve, the camera with it. Behind it a
 * trail of dashes, taken away again from behind a moment later. It comes down at the left of where the answer stands, and there the plane itself becomes the answer, all at once: it
 * bursts open into a dark box, past its size and back. In it three dots, as someone
 * types, then two lines, and a tick is stamped on it. The camera pulls back
 * to show all of it, and as it does a line is drawn from the answer back to
 * the letter, which nods as it arrives: the two are tied. It rests, sinks away, and begins again.

 */

/**
 * Numbers as this scene writes them: four decimals. Its camera enlarges the
 * picture, and a size rounded more coarsely is seen as a tremble.
 */
const f = (value: number) => String(Math.round(value * 1e4) / 1e4 + 0)
const size = (x: number, y = x) => `scale(${f(x)}, ${f(y)})`
const move = (x: number, y: number) => `translate(${f(x)}px, ${f(y)}px)`
const turn = (degrees: number) => `rotate(${f(degrees)}deg)`
/**
 * The camera's sheet is twice the frame each way and shown at half its size
 * when the camera is not close, so that it is drawn once, sharp enough for
 * the closest shot, and from then on only moved (styles/cta.css).
 */
export const SHEET = 2

const CARD_IN = 0.2
/** The letter is typed between these moments, a letter at a time at one speed, with a breath between lines. */
const TYPING = { from: 0.9, to: 4.3, breath: 0.16 } as const
const WRITTEN = TYPING.to
/** The pointer: where it comes from, when, and when it presses. */
const POINTER = { at: 4.3, lasts: 0.95, leaves: 5.8 } as const
export const PRESSED = 5.45
/** The button under the press: its size at moments counted from the press. Down, out past itself, a little under, there. */
const BOUNCE = [
  [-0.14, 1],
  [0.02, 0.74],
  [0.22, 1.2],
  [0.4, 0.95],
  [0.56, 1],
] as const
/** The letter leaves the button as a plane while the button springs out, and lands where the answer appears. */
export const FLIES = { from: PRESSED + 0.14, lasts: 2.9 } as const
/** The trail is taken away again from behind: how long after the plane. */
const TAKEN = 0.7
export const LANDS = FLIES.from + FLIES.lasts
/** Where it comes down the plane becomes the answer's bubble, all at once: from when, and for how long. */
export const BECOMES = { from: LANDS - 0.03, lasts: 0.11 } as const
/**
 * The bubble bursts out of where the plane struck, to the right: how narrow
 * and how low it starts, and how long each takes to settle. It is at its
 * height sooner than at its width, so it is seen to shoot across.
 */
const BURST = { wide: { from: 0.1, lasts: 0.62 }, high: { from: 0.4, lasts: 0.4 } } as const
const ANSWER = { dots: LANDS + 0.75, lines: LANDS + 2.3, stamped: LANDS + 3.15 } as const
/** Once the answer is stamped a line is drawn from it back to the letter, along the way the plane came. */
const LINK = { from: ANSWER.stamped + 0.3, lasts: 0.95 } as const
const LINKED = LINK.from + LINK.lasts
/** The camera's moves: when each starts and how long it takes; where it looks is said where it is used. */
const SHOTS = { caret: { at: 0.55, lasts: 1.05 }, button: { at: 4.15, lasts: 1 }, plane: { at: FLIES.from, lasts: 1.2 }, answer: { at: LANDS - 0.45, lasts: 1.1 }, wide: { at: ANSWER.stamped + 0.15, lasts: 1.2 } } as const
const CLOSE = { caret: 1.5, button: 1.7, plane: 1.2, answer: 1.4 } as const
const UNDRAWN = 1.02
const CARET = '|'

export const LEAVES = ANSWER.stamped + 3.2
export const ROUND = LEAVES + sceneTiming.recede + 0.4
export const STILL = ANSWER.stamped + 2

/** The size of the button at `t`: it swings from each size of its bounce to the next. */
function bounced(t: number): number {
  const since = t - PRESSED
  const next = BOUNCE.findIndex(([at]) => since <= at)
  if (next <= 0) return 1
  const [from, size] = BOUNCE[next - 1]
  const [to, then] = BOUNCE[next]
  return mix(size, then, swing((since - from) / (to - from)))
}

/** Where the plane is at `t`, where it points and how big it is, in a layout (the wide one when none is named). */
export function planeAt(t: number, layout: Layout = 'wide') {
  const { flightAt } = LAYOUTS[layout]
  // Thrown out by the button it is moving from the first moment, and faster still when it arrives: it flies into the answer, it does not park.
  const share = along(t, FLIES.from, FLIES.lasts)
  const flown = 0.55 * share + 0.45 * share * share
  const place = flightAt(flown)
  // Out of the button it is as small as the sign on it; it grows as it gets away.
  const grown = mix(0.55, 1.3, swing(along(t, FLIES.from, 0.9)))
  return { ...place, flown, grown }
}

/** What is written in the scene, the lines of the letter as they are to be typed, and which layout it is told in. */
export type LetterInput = { lines: readonly string[]; layout?: Layout }

export function letterStory({ lines, layout = 'wide' }: LetterInput) {
  const { BUBBLE_AT, BUTTON_AT, CARD, FRAME, LINES, REPLY, POINTER_FROM, outlineAt } = LAYOUTS[layout]
  const pointerTo = { x: BUTTON_AT.x + 4, y: BUTTON_AT.y + 4 }
  // One speed for the whole letter: every line takes as long as it has letters.
  const letters = lines.reduce((sum, line) => sum + line.length, 0) || 1
  const each = (TYPING.to - TYPING.from - TYPING.breath * (lines.length - 1)) / letters
  const starts = lines.map((_, index) => TYPING.from + TYPING.breath * index + each * lines.slice(0, index).reduce((sum, line) => sum + line.length, 0))
  /** How many letters of a line are typed at `t`. */
  const typed = (line: number, t: number) => Math.min(Math.max(Math.floor((t - starts[line]) / each + 1e-6), 0), lines[line].length)

  function partsAt(time: number): Parts {
    const t = time % ROUND
    const gone = easeExit(along(t, LEAVES, sceneTiming.recede))
    const parts: Parts = {}
    parts.stage = { opacity: 1 - gone, transform: `translate(0px, ${f(6 * gone)}px)` }

    // ── The letter ──
    const card = plop(t, CARD_IN, 0.7)
    const sent = swing(along(t, FLIES.from, 0.6))
    // It nods when the answer's line reaches it.
    parts.card = { transform: size(card * (1 + give(t, LINKED - 0.05) * 0.03)), opacity: popped(card) }
    parts.body = { opacity: 1 - 0.62 * sent }
    // The caret stands at the end of the line being typed: steady while it writes, blinking while it waits, gone once the letter is sent.
    const writing = Math.max(starts.findLastIndex((from) => t >= from), 0)
    const lit = t >= PRESSED ? false : t < TYPING.from || t > WRITTEN ? Math.floor(t * 2.2) % 2 === 0 : true
    lines.forEach((line, index) => {
      parts[`line-${index}`] = { text: line.slice(0, typed(index, t)) + (lit && index === writing ? CARET : '') }
    })
    parts.button = { transform: size(bounced(t)) }
    parts['sign-plane'] = { opacity: t < FLIES.from ? 1 : 0 }
    const ticked = plop(t, FLIES.from + 0.7)
    parts['sign-tick'] = { transform: size(ticked), opacity: popped(ticked) }

    // ── The pointer ──
    const came = along(t, POINTER.at, POINTER.lasts)
    const left = swing(along(t, POINTER.leaves, 0.6))
    const push = Math.sin(Math.PI * along(t, PRESSED - 0.12, 0.34))
    parts.pointer = {
      // Up sooner than across, so it comes in on a curve.
      transform: `${move(mix(POINTER_FROM.x, pointerTo.x, swing(came)) + 10 * left, mix(POINTER_FROM.y, pointerTo.y, easeOut(came)) + 14 * left)} ${size(1 - 0.16 * push)}`,
      opacity: Math.min(clamp(came * 4), 1 - left),
    }

    // ── The plane and its trail ──
    const plane = planeAt(t, layout)
    // One shape: the plane while it flies, the answer's bubble once it is down, and on the way between both at once.
    const become = along(t, BECOMES.from, BECOMES.lasts)
    // It bursts out of its left side: past its width, a little under it, then there; and it gives a little when the tick is stamped on it.
    const stampedOn = give(t, ANSWER.stamped + 0.2) * 0.04
    const wide = mix(BURST.wide.from, 1, plop(t, LANDS, BURST.wide.lasts)) * (1 + stampedOn)
    const high = mix(BURST.high.from, 1, plop(t, LANDS, BURST.high.lasts)) * (1 - stampedOn)
    parts.shape = {
      d: outlineAt(plane, become, plane.angle, plane.grown, wide, high),
      fill: become === 0 ? 'var(--paper)' : become === 1 ? 'var(--ink)' : `color-mix(in oklab, var(--ink) ${f(become * 100)}%, var(--paper))`,
      opacity: t >= FLIES.from ? 1 : 0,
    }
    // The trail is there as far as the plane has flown, and is taken away again as far as it had flown a moment ago.
    parts.trail = { dash: UNDRAWN * (1 - (t < FLIES.from ? 0 : plane.flown)) }
    parts['trail-gone'] = { dash: UNDRAWN * (1 - (t < FLIES.from + TAKEN ? 0 : planeAt(t - TAKEN, layout).flown)) }

    // The line from the answer back to the letter: drawn from its far end (a dash pushed along the way, so the offset is below nothing).
    parts.link = { dash: -UNDRAWN * (1 - swing(along(t, LINK.from, LINK.lasts))) }

    // ── The answer ──
    // What is in the bubble is pressed with it, and is there only once the bubble is.
    const stamped = along(t, ANSWER.stamped, 0.55)
    parts.bubble = { transform: size(wide, high) }
    const typing = Math.min(along(t, ANSWER.dots, 0.3), 1 - along(t, ANSWER.lines - 0.3, 0.3))
    for (let dot = 0; dot < 3; dot++) {
      const hop = Math.max(Math.sin(2 * Math.PI * (t * 1.15 - dot * 0.16)), 0)
      parts[`dot-${dot}`] = { transform: move(0, -4.5 * hop * typing), opacity: typing }
    }
    REPLY.forEach((_, index) => {
      const said = swing(along(t, ANSWER.lines + index * 0.3, 0.55))
      parts[`reply-${index}`] = { transform: move(0, 3 * (1 - said)), opacity: said }
    })
    // Stamped: it comes down large and askew and settles straight.
    parts.stamp = { transform: `${size(mix(1.6, 1, easeOut(stamped)))} ${turn(mix(-12, 0, easeOut(stamped)))}`, opacity: clamp(stamped * 5) }

    // ── The camera: what it looks at, how close, and never past the frame's edges ──
    const share = (shot: { at: number; lasts: number }) => swing(along(t, shot.at, shot.lasts))
    const to = (view: { x: number; y: number; close: number }, target: { x: number; y: number }, close: number, by: number) => ({ x: mix(view.x, target.x, by), y: mix(view.y, target.y, by), close: mix(view.close, close, by) })
    let view = { x: FRAME.w / 2, y: FRAME.h / 2, close: 1 }
    // While the letter is written the camera does not chase the caret, which sweeps right and jumps back left with
    // every line: it stays on the middle of the letter and sinks, once and slowly, from the first line to the last.
    const reading = { x: CARD.x + CARD.w / 2, y: mix(LINES[0].y, LINES[LINES.length - 1].y, swing(along(t, TYPING.from, WRITTEN - TYPING.from))) }
    view = to(view, reading, CLOSE.caret, share(SHOTS.caret))
    view = to(view, BUTTON_AT, CLOSE.button, share(SHOTS.button))
    view = to(view, plane, CLOSE.plane, share(SHOTS.plane))
    view = to(view, BUBBLE_AT, CLOSE.answer, share(SHOTS.answer))
    view = to(view, { x: FRAME.w / 2, y: FRAME.h / 2 }, 1, share(SHOTS.wide))
    const fit = (middle: number, length: number, close: number) => Math.min(Math.max(length / 2 - middle * close, length - length * close), 0)
    const x = (fit(view.x, FRAME.w, view.close) / FRAME.w) * 100
    const y = (fit(view.y, FRAME.h, view.close) / FRAME.h) * 100
    parts.cam = { transform: `translate(${f(x / SHEET)}%, ${f(y / SHEET)}%) ${size(view.close / SHEET)}` }
    return rounded(parts)
  }

  return { partsAt, still: STILL }
}
