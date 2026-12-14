import { LOCKUP, WORDMARK } from '@/lib/brand/sel-geometry'

/** CSS pixels: the wordmark's height, at which Sel beside it is just over its least size of 24. */
const WORD = 28
const scale = WORD / WORDMARK.height
const sel = LOCKUP.markSize.h * scale
const gap = LOCKUP.gapHorizontal * scale

/** The measures of the horizontal lockup in the header, where its two parts are set side by side. */
export const HOME_MARK = { word: WORD, sel, gap } as const
