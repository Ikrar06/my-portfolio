import { BAR_X, BARS, BATCH, CELLS, ROUTE, ROWS, SHEET, SHEET_ROWS, TAG, TRACKS } from '@/components/scene/studies/iconnet-opex-dashboard/layout'
import { sceneTiming } from '@/lib/motion/tokens'
import { pointOn } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The story of the ICONNET finance dashboard's scene as a function of time.
 * A spreadsheet is uploaded and its rows are read, one by one, into a batch
 * that stays pending; each row is joined with what master data knows about
 * it; a review passes over the batch and only then is it confirmed; and only
 * confirmed rows travel on, each into the budget line it belongs to, where
 * the realisation rises against the budget. Nothing here touches the page.
 */
const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const MAP = { from: 0.1, lasts: 0.4 }
const SHEET_IN = 0.2
const LABELS = 0.55
const READ = { first: 1.0, each: 0.3, lasts: 0.6 }
const PENDING = 1.45
const ENRICH = 0.2
const SCAN = { from: 3.2, lasts: 1.2 }
/** The moment the batch is confirmed: after the review has passed the last row. */
export const CONFIRM = SCAN.from + SCAN.lasts + 0.15
const SEND = { first: CONFIRM + 0.55, each: 0.28, lasts: 0.8 }
const RISE = 0.45
const END = SEND.first + SEND.each * (ROWS.length - 1) + SEND.lasts + RISE + 0.1
/** The finished picture is what the round was for, so it is looked at a little longer than the engine's rest. */
const LOOK = 1.4

export const LOOP = END + LOOK + rest + recede
/** A moment in the rest: read, confirmed and charted. */
export const STILL = END + (LOOK + rest) / 2

/** When a row leaves the sheet and when it lands in the batch. */
const leaves = (row: number) => READ.first + row * READ.each
export const arrives = (row: number) => leaves(row) + READ.lasts
/** When a row's packet leaves for the chart and when it lands in its budget line. */
const sent = (row: number) => SEND.first + row * SEND.each
export const landed = (row: number) => sent(row) + SEND.lasts

/** The review goes down the batch from its top edge to its bottom edge, from rest to rest. */
const SCAN_SPAN = { top: BATCH.y - BATCH.h / 2 + 8, bottom: BATCH.y + BATCH.h / 2 - 8 }
const scanY = (t: number) => mix(SCAN_SPAN.top, SCAN_SPAN.bottom, swing(along(t, SCAN.from, SCAN.lasts)))
/** When the review reaches a row: `swing` turned inside out. */
export const reviewed = (row: number) => {
  const share = (ROWS[row].y - SCAN_SPAN.top) / (SCAN_SPAN.bottom - SCAN_SPAN.top)
  return SCAN.from + (SCAN.lasts * Math.acos(1 - 2 * share)) / Math.PI
}

/** How much of each budget line is realised at `t`, from 0 to 1 of its budget. */
export function filled(time: number): number[] {
  const t = time % LOOP
  return BARS.map(({ realised }, bar) => {
    const mine = ROUTE.flatMap((to, row) => (to === bar ? [row] : []))
    return mine.reduce((sum, row) => sum + (realised / mine.length) * easeOut(along(t, landed(row), RISE)), 0)
  })
}

const fade = (t: number, from: number, lasts = 0.3) => easeOut(along(t, from, lasts))

function sheetParts(parts: Parts, t: number) {
  const there = plop(t, SHEET_IN)
  const drop = 18 * (1 - easeOut(along(t, SHEET_IN, 0.5)))
  parts.sheet = { transform: `${move(SHEET.x, SHEET.y - drop + bob(t, sceneTiming.bob.near, 3.4))} ${size(there)}`, opacity: popped(there) }
  // A row's cells leave the sheet as the row is read.
  SHEET_ROWS.forEach((_, row) => (parts[`cells-${row}`] = { opacity: 1 - along(t, leaves(row), 0.08) }))
}

function rowParts(parts: Parts, t: number) {
  ROWS.forEach((slot, row) => {
    const share = along(t, leaves(row), READ.lasts)
    const from = { x: SHEET.x + (CELLS[0].x + CELLS[2].x + CELLS[2].w) / 2, y: SHEET.y + SHEET_ROWS[row] + bob(t, sceneTiming.bob.near, 3.4) }
    const x = mix(from.x, slot.x, swing(share))
    // Read straight across: a row stands at the same height in the sheet as in the batch.
    const y = mix(from.y, slot.y, easeInOut(share))
    const landing = give(t, arrives(row))
    const spread = share > 0 ? 1 : 0
    parts[`row-${row}`] = { transform: `${move(x, y)} ${size(mix(0.84, 1, swing(share)) * (1 + landing * 0.05), 1 - landing * 0.12)}`, opacity: spread }
    parts[`lit-${row}`] = { opacity: fade(t, reviewed(row), 0.2) }
    const joined = plop(t, arrives(row) + ENRICH, 0.4)
    parts[`tag-${row}`] = { transform: `${move(slot.x + TAG.x + TAG.w / 2, slot.y)} ${size(joined)}`, opacity: popped(joined) }
  })
}

function reviewParts(parts: Parts, t: number) {
  const scanning = along(t, SCAN.from, SCAN.lasts)
  parts.scan = { transform: move(BATCH.x, scanY(t)), opacity: Math.min(1, Math.sin(Math.PI * scanning) * 4) }
  const out = easeExit(along(t, CONFIRM, 0.2))
  // The two states grow into place without passing their size: their neighbours on the line stand close on a phone.
  const pending = fade(t, PENDING, 0.35)
  parts.pending = { transform: `translate(-50%, 0%) scale(${n((0.8 + 0.2 * pending) * (1 - 0.2 * out))})`, opacity: pending * (1 - out) }
  const confirmed = fade(t, CONFIRM + 0.1, 0.35)
  parts.confirmed = { transform: `translate(-50%, 0%) scale(${n(0.8 + 0.2 * confirmed)})`, opacity: confirmed }
  const check = plop(t, CONFIRM + 0.25)
  parts.check = { transform: `scale(${n(check)})`, opacity: popped(check) }
  parts['frame-lit'] = { opacity: fade(t, CONFIRM, 0.25) }
}

function sendParts(parts: Parts, t: number) {
  TRACKS.forEach((track, row) => {
    const share = along(t, sent(row), SEND.lasts)
    const place = pointOn(track, swing(share))
    const born = plop(t, sent(row) - 0.2, 0.25)
    const gone = along(t, landed(row) - 0.08, 0.12)
    parts[`packet-${row}`] = { transform: `${move(place.x, place.y)} ${size(born * (1 - gone))}`, opacity: popped(born) * (1 - gone) }
    // Drawn behind the packet; once it has landed the trail follows it in, from its tail.
    const after = swing(along(t, landed(row) + 0.1, 0.5))
    // Shown only while any of it is drawn: a round cap would leave a dot where nothing is.
    parts[`trail-${row}`] = { dash: Math.round((share < 1 ? 1 - swing(share) : -after) * 1000) / 1000, opacity: share > 0 && after < 1 ? 1 : 0 }
  })
  const levels = filled(t)
  BARS.forEach(({ y }, bar) => {
    const hit = ROUTE.reduce<number>((sum, to, row) => sum + (to === bar ? give(t, landed(row)) : 0), 0)
    parts[`bar-${bar}`] = { transform: `${move(BAR_X, y)} ${size(1 - hit * 0.03, 1 + hit * 0.06)}` }
    parts[`fill-${bar}`] = { transform: move(levels[bar] * BARS[bar].budget, 0) }
  })
}

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    map: { opacity: fade(t, MAP.from, MAP.lasts) },
    file: { opacity: fade(t, LABELS), transform: `translate(-50%, ${n(-6 * (1 - fade(t, LABELS)))}px)` },
    opex: { opacity: fade(t, LABELS + 0.1), transform: `translate(-50%, ${n(-6 * (1 - fade(t, LABELS + 0.1)))}px)` },
    legend: { opacity: fade(t, LABELS + 0.2), transform: `translate(0px, ${n(6 * (1 - fade(t, LABELS + 0.2)))}px)` },
  }
  sheetParts(parts, t)
  rowParts(parts, t)
  reviewParts(parts, t)
  sendParts(parts, t)
  return rounded(parts)
}
