import { LOCKUP, WORDMARK } from '@/lib/brand/sel-geometry'

/**
 * The big lockup is the stage of the closing band, and these are measures on
 * it, in the lockup's own units (lib/brand/sel-geometry.ts: the mark, a gap,
 * then the letters, 168 high).
 */
const WORD_X = LOCKUP.markSize.w + LOCKUP.gapHorizontal
const X_LINE = WORDMARK.height - WORDMARK.xHeight
export const STAGE = { width: WORD_X + WORDMARK.width, height: WORDMARK.height } as const

/** The dot of the i, which hops: where its middle rests, and its size. */
export const DOT = { x: WORD_X + WORDMARK.tittle.w / 2, y: WORDMARK.tittle.h / 2, size: WORDMARK.tittle.w } as const

/** Where the big mark's eyes look from: the middle of the mark, which stands on the baseline. */
export const MARK_EYES_AT = { x: LOCKUP.markSize.w / 2, y: WORDMARK.height - LOCKUP.markSize.h / 2 } as const

/**
 * The flat tops the dot may land on, each the middle of a level stretch of a
 * letter (lib/brand/wordmark-paths.ts; a stroke is 28 wide round its centre
 * line): the top of the k's stem, the level end of each r's arm (7 long,
 * after the curve), and the top of the a's stem. Never a curve.
 */
export const PERCHES = {
  k: { x: WORD_X + 63, y: 0 },
  r: { x: WORD_X + (221.235 + 228.235) / 2, y: X_LINE },
  a: { x: WORD_X + 340.235, y: X_LINE },
  end: { x: WORD_X + (431.235 + 438.235) / 2, y: X_LINE },
} as const
