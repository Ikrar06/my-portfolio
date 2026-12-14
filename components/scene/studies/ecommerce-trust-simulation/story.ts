import { sceneTiming } from '@/lib/motion/tokens'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, bob, clamp, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'
import { CONVERSION } from './copy'
import { BURST_FAKES, CART, CART_SIZE, RUN, FAKES, GENUINE, GONE, HONEST_STARS, IN_CART, PHASES, PRODUCT, PRODUCT_STARS, READ_TO, SHOPPER, SHOWN_SLOTS, STACK, tickX } from './layout'

/**
 * The story of the trust scene as a function of time. BudgetBeats, a
 * low-quality product, has a few honest, low-star reviews; a shopper reads
 * the top three, turns away and leaves, and conversion stays at 0%. Then the
 * burst: fake five-star reviews drop onto the list one after another, push
 * the honest ones out of sight and light up the product's rating while its
 * quality stays where it was. The next shopper reads the same top three, all
 * of them fake now, and drops into the cart, and conversion counts up to 54%.
 * The run of iterations across the top keeps time. Nothing here touches the page.
 */
const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const SETUP = { map: 0.1, product: 0.25, names: 0.55, genuine: 0.6, each: 0.14, cart: 0.95, count: 1.05 }
const SHOPPER_A = { born: 1.5, read: 1.85, readFor: 1.1, shake: 3.0, leave: 3.45, leaveFor: 0.5 }
const BURST = { first: 3.75, each: 0.3 }
const MAINTENANCE_FAKE = 9.3
const SHOPPER_B = { born: 5.7, read: 6.0, readFor: 1.1, nod: 7.15, hop: 7.4, hopFor: 0.6 }
const LANDS = SHOPPER_B.hop + SHOPPER_B.hopFor
const COUNT = { from: LANDS + 0.1, lasts: 1.1 }
/** When the run is in each phase, as stretches of the iterations it passes. */
const RUN_TIMES = [
  { from: 0.6, to: 3.4, iterations: [0, PHASES.baseline[1]] },
  { from: 3.5, to: 5.4, iterations: [PHASES.baseline[1], PHASES.burst[1]] },
  { from: 5.6, to: 10.6, iterations: [PHASES.burst[1], PHASES.maintenance[1]] },
] as const
const END = 10.7
/** The bought product and its number are what the round is for, so they are looked at a little longer. */
const LOOK = 0.8

export const LOOP = END + LOOK + rest + recede
/** A moment in the rest: every review in sight fake, the cart lit, the conversion counted. */
export const STILL = END + (LOOK + rest) / 2

/** When the review of the campaign numbered `fake` lands on top of the list. */
const arrives = (fake: number) => (fake < BURST_FAKES ? BURST.first + fake * BURST.each : MAINTENANCE_FAKE)
const SLIDE = 0.35
/** How long after a review of the campaign starts pushing the list down it is there itself. */
const LANDING = 0.2

/** The beats the meaning rests on, for the tests. */
export const BEATS = {
  burst: BURST.first,
  shopperA: { read: SHOPPER_A.read, leave: SHOPPER_A.leave },
  shopperB: { read: SHOPPER_B.read, lands: LANDS },
} as const

/** How far the run has got, in iterations from the first. */
function iteration(t: number) {
  let reached = 0
  for (const { from, to, iterations } of RUN_TIMES) if (t >= from) reached = mix(iterations[0], iterations[1], easeInOut(along(t, from, to - from)))
  return reached
}

/** Which phase is named: the one the run is in. */
const phaseAt = (t: number) => (t < RUN_TIMES[1].from ? 'baseline' : t < RUN_TIMES[2].from ? 'burst' : 'maintenance')

/** The slot of a review that was in `slot` when it came, pushed down by every review of the campaign after it. */
const slotOf = (t: number, slot: number, after: number) => {
  let pushed = slot
  for (let fake = after; fake < FAKES; fake += 1) pushed += easeInOut(along(t, arrives(fake), SLIDE))
  return pushed
}

/** A review card in its slot: it fades once it is pushed out of sight. */
function review(t: number, slot: number, born: number) {
  // A list does not bounce: a review settles into its slot from a little above, without growing past its size.
  const up = easeOut(along(t, born, 0.3))
  const drop = 12 * (1 - up)
  const out = clamp((slot - (SHOWN_SLOTS - 0.8)) / 0.6)
  return { transform: `${move(STACK.x + STACK.w / 2, STACK.top + STACK.h / 2 + slot * STACK.slot - drop)} ${size(0.94 + 0.06 * up)}`, opacity: up * (1 - out) }
}

function reviews(parts: Parts, t: number) {
  GENUINE.forEach((_, index) => (parts[`genuine-${index}`] = review(t, slotOf(t, GENUINE.length - 1 - index, 0), SETUP.genuine + index * SETUP.each)))
  // A new review lands once the one on top has made room for it, so they never overlap.
  for (let fake = 0; fake < FAKES; fake += 1) parts[`fake-${fake}`] = review(t, slotOf(t, 0, fake + 1), arrives(fake) + LANDING)
}

/** The run of iterations: how far it has been drawn, the playhead, and the name of the phase it is in. */
function run(parts: Parts, t: number) {
  const now = iteration(t)
  const shown = easeOut(along(t, SETUP.map, 0.4))
  parts.map = { opacity: shown }
  parts.progress = { dash: Math.round((1 - now / PHASES.maintenance[1]) * 1000) / 1000 }
  parts['burst-lit'] = { opacity: easeOut(along(t, BURST.first - 0.2, 0.3)) }
  parts.playhead = { transform: `${move(tickX(now), RUN.y)} ${size(plop(t, RUN_TIMES[0].from - 0.3))}` }
  const phase = phaseAt(t)
  for (const name of ['baseline', 'burst', 'maintenance'] as const) {
    const start = name === 'baseline' ? SETUP.names : RUN_TIMES[name === 'burst' ? 1 : 2].from
    const on = phase === name ? easeOut(along(t, start, 0.3)) : 0
    parts[`phase-${name}`] = { transform: `translate(0px, ${n(-5 * (1 - on))}px)`, opacity: on }
  }
}

/** The product: its card, the honest stars of its rating and the ones the campaign lights. */
function product(parts: Parts, t: number) {
  const hit = [2, 3, 4].reduce((sum, star) => sum + give(t, arrives((star - HONEST_STARS) * 2) + 0.15) * 0.4, 0)
  const up = plop(t, SETUP.product)
  parts.product = { transform: `${move(PRODUCT.x, PRODUCT.y + bob(t, sceneTiming.bob.near, 3.4))} ${size(up * (1 + hit * 0.04), up * (1 - hit * 0.05))}`, opacity: popped(up) }
  PRODUCT_STARS.forEach((_, star) => {
    const lit = star < HONEST_STARS ? plop(t, SETUP.product + 0.25 + star * 0.08) : plop(t, arrives((star - HONEST_STARS) * 2) + 0.15, 0.4)
    parts[`star-${star}`] = { transform: size(lit), opacity: popped(lit) }
  })
  const named = easeOut(along(t, SETUP.names, 0.3))
  for (const name of ['name', 'quality']) parts[name] = { transform: `translate(-50%, ${n(6 * (1 - named))}px)`, opacity: named }
}

/** Reading down the top three: eyes to the reviews, sliding down beside them. */
const reading = (t: number, from: number, lasts: number) => mix(SHOPPER.y, READ_TO, swing(along(t, from, lasts)))

/** The first shopper reads the honest reviews, shakes its head and goes. */
function shopperA(t: number) {
  const up = plop(t, SHOPPER_A.born)
  const q = along(t, SHOPPER_A.shake, SHOPPER_A.leave - SHOPPER_A.shake)
  const shake = q > 0 && q < 1 ? 16 * Math.sin(2 * Math.PI * 2 * q) * (1 - q) : 0
  const away = easeExit(along(t, SHOPPER_A.leave, SHOPPER_A.leaveFor))
  const y = reading(t, SHOPPER_A.read, SHOPPER_A.readFor)
  const looking = t >= SHOPPER_A.read && t < SHOPPER_A.shake
  return {
    body: { transform: `${move(mix(SHOPPER.x, GONE.x, away), mix(y, GONE.y, away))} ${turn(shake)} ${size(up * (1 - 0.4 * away))}`, opacity: popped(up) * (1 - away) },
    eyes: { transform: move(looking ? -2.5 : shake / 8, 0) },
  }
}

/** The second shopper reads the fake reviews, nods and drops into the cart. */
function shopperB(t: number) {
  const up = plop(t, SHOPPER_B.born)
  const nod = give(t, SHOPPER_B.nod) * 0.25
  const landed = give(t, LANDS) * 0.3
  const q = along(t, SHOPPER_B.hop, SHOPPER_B.hopFor)
  const y = reading(t, SHOPPER_B.read, SHOPPER_B.readFor)
  const hopY = mix(y, IN_CART.y, easeInOut(q)) - 46 * Math.sin(Math.PI * q)
  const squash = nod + landed
  const looking = t >= SHOPPER_B.read && t < SHOPPER_B.nod
  return {
    body: { transform: `${move(SHOPPER.x, hopY)} ${size(up * (1 + squash) * (t >= LANDS ? 0.85 : 1), up * (1 - squash) * (t >= LANDS ? 0.85 : 1))}`, opacity: popped(up) },
    eyes: { transform: move(looking ? -2.5 : 0, q > 0 ? 2 : 0) },
  }
}

/** The line beside the three reviews a shopper reads, drawn as it reads them. */
function bracket(t: number) {
  const second = t >= SHOPPER_B.born
  const from = second ? SHOPPER_B.read : SHOPPER_A.read
  const lasts = second ? SHOPPER_B.readFor : SHOPPER_A.readFor
  const ends = second ? SHOPPER_B.hop : SHOPPER_A.leave
  const seen = easeOut(along(t, from - 0.1, 0.2)) * (1 - easeOut(along(t, ends, 0.25)))
  return { dash: Math.round((1 - swing(along(t, from, lasts))) * 1000) / 1000, opacity: seen }
}

/** The cart, lit once it holds a shopper, and the conversion counted under it. */
function cart(parts: Parts, t: number) {
  const up = plop(t, SETUP.cart)
  const hit = give(t, LANDS) * 0.35
  parts.cart = { transform: `${move(CART.x, CART.y)} ${size(CART_SIZE * up * (1 + hit * 0.3), CART_SIZE * up * (1 - hit * 0.3))}`, opacity: popped(up) }
  parts['cart-lit'] = { opacity: easeOut(along(t, LANDS, 0.25)) }
  const shown = plop(t, SETUP.count)
  const pulse = give(t, COUNT.from + COUNT.lasts) * 0.1
  parts.count = { transform: `translate(-50%, -50%) scale(${n(shown * (1 + pulse))})`, opacity: popped(shown) }
  parts['count-label'] = { opacity: easeOut(along(t, SETUP.count + 0.1, 0.3)) }
  parts['count-text'] = { text: `${Math.round(CONVERSION * easeOut(along(t, COUNT.from, COUNT.lasts)))}%` }
}

/** Everything the scene writes at `time` seconds. */
export function partsAt(time: number): Parts {
  const t = time % LOOP
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
  }
  run(parts, t)
  product(parts, t)
  reviews(parts, t)
  const a = shopperA(t)
  const b = shopperB(t)
  parts['shopper-a'] = a.body
  parts['eyes-a'] = a.eyes
  parts['shopper-b'] = b.body
  parts['eyes-b'] = b.eyes
  parts.bracket = bracket(t)
  cart(parts, t)
  return rounded(parts)
}
