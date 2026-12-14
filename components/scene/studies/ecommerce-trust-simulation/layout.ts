import { at } from '@/lib/scene/curve'

/**
 * Where everything in the trust scene stands, in the drawing's own units:
 * the run of twenty iterations across the top, the product on the left, its
 * reviews in the middle, newest on top, and the shopper and the cart on the
 * right. Nothing here moves; story.ts says when and how.
 */
export const VIEW = { w: 480, h: 432 } as const

/** The run: twenty iterations; baseline is 1 to 3, the burst 4 and 5, maintenance the rest. */
export const ITERATIONS = 20
export const RUN = { from: 40, to: 440, y: 36 } as const
export const tickX = (index: number) => RUN.from + (index * (RUN.to - RUN.from)) / (ITERATIONS - 1)
export const PHASES = { baseline: [0, 2], burst: [3, 4], maintenance: [5, 19] } as const

/** The product: a card with headphones on it and the five stars of its rating. */
export const PRODUCT = { ...at(100, 194), w: 144, h: 184, r: 20 } as const
export const PRODUCT_STARS = [-46, -23, 0, 23, 46] as const
export const PRODUCT_STARS_Y = 58
/** Stars of the rating that honest reviews give it; the rest are only lit by the campaign. */
export const HONEST_STARS = 2

/** The reviews: one column of cards, a slot each, the newest in the top slot. */
export const STACK = { x: 194, top: 104, w: 140, h: 38, slot: 46, r: 10 } as const
/** Slots that can be seen; a card pushed below them fades out. */
export const SHOWN_SLOTS = 4
export const REVIEW_STARS = [14, 28, 42, 56, 70] as const
/** Stars each honest review gives, oldest first: few, as the product is a low-quality one. */
export const GENUINE = [1, 2, 1] as const
/** The campaign's reviews: five in the burst, then one more in maintenance. */
export const FAKES = 6
export const BURST_FAKES = 5

/** How many reviews a shopper reads: the impulsive persona reads 3. */
export const READS = 3
export const BRACKET = { x: 348, top: STACK.top, bottom: STACK.top + READS * STACK.slot - (STACK.slot - STACK.h) } as const

/** The shopper: where it turns up, how far down it reads, the cart and where it sits in it. */
export const SHOPPER = { r: 14, ...at(402, 116) } as const
export const READ_TO = BRACKET.bottom - 14
export const CART = at(402, 304)
/** The cart is drawn at this size round its middle. */
export const CART_SIZE = 1.3
export const IN_CART = at(402, 272)
export const GONE = at(440, 232)
export const COUNT_Y = 380

/** A five-pointed star of radius `r` round its middle. */
export function starPath(r: number) {
  const points = Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 ? r * 0.45 : r
    const angle = ((-90 + index * 36) * Math.PI) / 180
    return `${Math.round(radius * Math.cos(angle) * 100) / 100} ${Math.round(radius * Math.sin(angle) * 100) / 100}`
  })
  return `M${points.join('L')}Z`
}
