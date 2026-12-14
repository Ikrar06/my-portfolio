import { sceneTiming } from '@/lib/motion/tokens'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, easeExit, easeInOut, easeOut, give, plop, swing } from '@/lib/scene/shape'
import { CELLS, COLUMNS, LANES, PHONE, PILL, placeOn, ROWS, THRESHOLD, THUMB, distanceTo } from './layout'

/**
 * The story of the MyFriends scene as a function of time. A thumb is slid
 * along the slide-to-send widget and let go short of the threshold, so it
 * snaps back and nothing is sent; slid again past 80%, the alert goes out
 * down the three layers of the notification system at once, each reaching
 * the phone states it was built for, until every phone, in the foreground,
 * in the background and terminated, is lit and ringing. Then one cancel
 * takes all three layers down together and the slide returns to its start.
 * Nothing here touches the page.
 */
export * from './layout'

const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const TRY = { from: 0.7, lasts: 0.75, snap: 1.6, back: 0.3 }
/** How far the first slide gets before it is let go: short of the threshold. */
export const TRY_PEAK = 0.55
const SLIDE = { from: 2.2, lasts: 1.1 }
export const SENT = SLIDE.from + SLIDE.lasts
/** When the second slide passes the threshold, found the way it is eased. */
export const CROSS = (() => {
  for (let t = SLIDE.from; t < SENT; t += 0.01) if (easeInOut(along(t, SLIDE.from, SLIDE.lasts)) >= THRESHOLD) return Math.round(t * 100) / 100
  return SENT
})()
/** The alerts leave one layer after another, and go at a pace that suits their length. */
const LEAVE = { first: SENT + 0.1, each: 0.15 }
const PACE = { base: 0.3, perUnit: 1 / 460 }
const DROP = 0.35
/** The phones ring together, on the beat of a timer, once they are awake. */
const RING = 0.9
export const CANCEL = 8.2
const UNDO = 0.55
const END = CANCEL + 1.7

export const LOOP = END + rest + recede
/** A ring of every phone while all three layers are lit: the whole system at work. */
export const STILL = SENT + RING * 4 + 0.12

const leaves = (layer: number) => LEAVE.first + layer * LEAVE.each
const lasts = (layer: number) => PACE.base + LANES[layer].total * PACE.perUnit

/** When a layer's alert passes a state on its lane, found by undoing the swing it goes with. */
export function litAt(layer: number, column: number): number {
  const share = distanceTo(layer, column) / LANES[layer].total
  return leaves(layer) + (lasts(layer) * Math.acos(1 - 2 * share)) / Math.PI
}

const firstLit = (column: number) => Math.min(...CELLS.filter(([, c]) => c === column).map(([layer]) => litAt(layer, column)))
/** When a phone wakes: once the first layer to reach it has dropped down to it. */
export const wokeAt = (column: number) => firstLit(column) + DROP

/** A line drawn from its start as far as `dash` leaves; one not drawn at all is hidden, or its round cap would show as a dot. */
function traced(dash: number) {
  const kept = Math.round(dash * 1000) / 1000
  return { dash: kept, opacity: kept >= 0.999 ? 0 : 1 }
}

/** How much of the slide the thumb has covered. */
function slid(t: number): number {
  if (t < TRY.snap) return TRY_PEAK * easeOut(along(t, TRY.from, TRY.lasts))
  if (t < SLIDE.from) return TRY_PEAK * (1 - easeOut(along(t, TRY.snap, TRY.back)))
  if (t < CANCEL) return easeInOut(along(t, SLIDE.from, SLIDE.lasts))
  return 1 - easeInOut(along(t, CANCEL, 0.6))
}

/** The last time a phone was set ringing: when it woke, then on every beat after. */
function rang(t: number, woke: number): number {
  if (t < woke) return -1
  const beat = SENT + Math.floor((t - SENT) / RING) * RING
  return Math.max(woke, beat)
}

function slide(parts: Parts, t: number, off: number) {
  const share = slid(t)
  const pushed = give(t, CROSS) * 0.5 + give(t, SENT)
  // The widget is wide: it settles into place rather than plopping past its size, which would run off the card.
  const shown = easeOut(along(t, 0.1, 0.4))
  parts.pill = { transform: `${move(PILL.x, PILL.y)} ${size(0.94 + 0.06 * shown)}`, opacity: shown }
  // The fill shows once it is more than a sliver behind the thumb.
  parts.slide = { ...traced(1 - share), opacity: Math.min(1, share * 12) }
  parts.thumb = { transform: `${move(-THUMB.reach + share * THUMB.reach * 2, 0)} ${size(1 + pushed * 0.12, 1 - pushed * 0.14)}` }
  parts['pill-text'] = { opacity: 1 - easeOut(along(t, TRY.from - 0.2, 0.25)) + easeOut(along(t, CANCEL + 1.45, 0.25)) }
  const named = easeOut(along(t, 0.6, 0.3))
  parts.mark = { transform: `translate(-50%, ${n(-6 * (1 - named))}px)`, opacity: named }
  parts['mark-lit'] = { transform: `translate(-50%, 0px) scale(${n(1 + give(t, CROSS) * 0.1)})`, opacity: easeOut(along(t, CROSS, 0.2)) * (1 - off) }
  const chip = plop(t, CANCEL)
  parts.cancel = { transform: `translate(-50%, -50%) scale(${n(chip)})`, opacity: popped(chip) * (1 - easeExit(along(t, CANCEL + 1.3, 0.3))) }
}

function layers(parts: Parts, t: number, off: number) {
  parts.map = { opacity: easeOut(along(t, 0.3, 0.4)) }
  ROWS.forEach((_, layer) => {
    const lane = LANES[layer]
    const share = along(t, leaves(layer), lasts(layer))
    const place = placeOn(lane, lane.total * swing(share))
    const born = plop(t, leaves(layer) - 0.2, 0.25)
    const gone = along(t, leaves(layer) + lasts(layer) - 0.08, 0.12)
    parts[`lane-${layer}`] = traced(1 - swing(share) * (1 - off))
    parts[`ball-${layer}`] = { transform: `${move(place.x, place.y)} ${size(born * (1 - gone))}`, opacity: popped(born) * (1 - gone) }
    const named = easeOut(along(t, 0.6 + layer * 0.08, 0.3))
    parts[`row-${layer}`] = { transform: `translate(0px, ${n(6 * (1 - named))}px)`, opacity: named }
  })
  for (const [layer, column] of CELLS) {
    const at = litAt(layer, column)
    parts[`cell-${layer}-${column}`] = { transform: `${move(COLUMNS[column], ROWS[layer])} ${size(1 + give(t, at) * 0.2)}`, opacity: easeOut(along(t, at, 0.2)) * (1 - off) }
  }
}

function phones(parts: Parts, t: number, off: number) {
  const live = 1 - along(t, CANCEL, 0.15)
  COLUMNS.forEach((x, column) => {
    const woke = wokeAt(column)
    const struck = rang(t, woke)
    const since = t - struck
    const ringing = struck >= 0 && t < CANCEL + 0.15
    const shake = ringing ? give(t, struck) * 5 * live : 0
    const landed = give(t, woke)
    const stands = plop(t, 0.35 + column * 0.08)
    parts[`drop-${column}`] = traced(1 - easeOut(along(t, firstLit(column), DROP)) * (1 - off))
    parts[`phone-${column}`] = { transform: `${move(x, PHONE.y)} ${turn(shake)} ${size(stands * (1 + landed * 0.06), stands * (1 - landed * 0.08))}`, opacity: popped(stands) }
    parts[`phone-lit-${column}`] = { opacity: easeOut(along(t, woke, 0.2)) * (1 - off) }
    const flash = ringing ? Math.min(1, since / 0.08) * (1 - swing(along(since, 0.1, 0.7))) * live : 0
    parts[`ring-${column}`] = { transform: size(0.85 + 0.3 * easeOut(along(since, 0, 0.8))), opacity: flash }
    const named = easeOut(along(t, 0.75 + column * 0.08, 0.3))
    parts[`col-${column}`] = { transform: `translate(-50%, ${n(6 * (1 - named))}px)`, opacity: named }
  })
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const off = easeInOut(along(t, CANCEL, UNDO))
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
  }
  slide(parts, t, off)
  layers(parts, t, off)
  phones(parts, t, off)
  return rounded(parts)
}
