import { DOT, MARK_EYES_AT, PERCHES, STAGE } from '@/data/crowd'
import { sceneTiming, selTiming } from '@/lib/motion/tokens'
import { n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, easeOut, plop } from '@/lib/scene/shape'

/**
 * The story of the big lockup in the closing band.
 *
 * Once: the lockup is drawn line by line, the k's arms opened from behind a
 * mask, and the dot of the i plops onto it.
 *
 * Then, without end: the dot hops down the word along the flat tops of the
 * letters (the k's stem, the first r's arm, the a's stem, the last r's arm)
 * and back, each hop a real throw (level speed across, one gravity down),
 * and rests on the i; every other round it has eyes there for a moment. The
 * mark's eyes follow it while it is on its way.
 *
 * Where eyes look when a pointer is about, or when "Write to me" is pointed
 * at, is not told here (components/site/cta-stage.tsx).
 */

/** The strokes of the lockup, in the order they are drawn, and when each starts. */
const STROKES = [
  ['mark-left', 0.15],
  ['mark-right', 0.25],
  ['w-i', 0.45],
  ['w-k', 0.6],
  ['w-r', 0.9],
  ['w-a-ring', 1.05],
  ['w-a', 1.2],
  ['w-r-end', 1.32],
] as const
const STROKE_LASTS = 0.5
/** A stroke not yet drawn is pushed a little past its own start, so no hairline of it shows at the seam. */
const UNDRAWN = 1.02
const MARK_EYES = 0.65
const K_ARMS = { from: 0.78, lasts: 0.35 } as const
/** When the dot plops onto the i, and when its first round begins. */
const DOT_IN = 0.75
/**
 * A move on the stage, as a share of the stage's width (its container). Not a
 * share of the dot's own size: Safari rounds that to whole pixels first, and
 * twenty dots away the dot would stand six pixels beside the letter.
 */
const share = (units: number) => Math.round((units / STAGE.width) * 100_000) / 1000 + 0
const across = (x: number, y: number) => `translate(${share(x)}cqw, ${share(y)}cqw)`

export const LEAD = 1.6
/** In a round: when the dot sets off, and how long it stays at the far end before it turns back. */
const SETS_OFF = 0.5
const TURNS = 0.45
/** How long the dot rests on the i, and its eyes there every other round. */
const REST = 3.4
const DOT_EYES = { after: 0.6, lasts: 1.6, fade: 0.2, blinks: [0.7, 1.1] } as const
const BLINK = 0.16
/** Eyes blink at uneven times: the gaps between blinks, in turn. */
const BLINK_GAPS = [2.7, 4.1, 1.9, 5.3, 3.2] as const
const BLINK_CYCLE = BLINK_GAPS.reduce((sum, gap) => sum + gap, 0)
type Point = { x: number; y: number }
/** One hop: crouch at `from`, leave at `leaves`, land at `lands` on `to`, under gravity `g` with first speed `up`. */
type Hop = { from: Point; to: Point; crouches: number; leaves: number; lands: number; g: number; up: number; way: -1 | 0 | 1 }

const HOME: Point = { x: DOT.x, y: DOT.y }
/** Where the dot's middle is when it sits on a flat top. */
const on = (perch: Point): Point => ({ x: perch.x, y: perch.y - DOT.size / 2 })
const K = on(PERCHES.k)
const R = on(PERCHES.r)
const A = on(PERCHES.a)
const END = on(PERCHES.end)
const { hop: HOP } = sceneTiming

/**
 * A way: the places the dot visits in turn from `from`, beginning at `at`.
 * Each hop is a throw: across at one speed, up and down under one gravity,
 * its top `HOP.clear` of the dot's size over the higher of the two places. A
 * longer or higher hop takes longer, within limits; gravity follows from that.
 */
function way(from: Point, stops: readonly Point[], at: number): { hops: Hop[]; ends: number } {
  let now = at
  let here = from
  const hops = stops.map((to): Hop => {
    const far = Math.max(Math.abs(to.x - here.x), Math.abs(to.y - here.y) * 1.6)
    const flight = Math.min(Math.max(far * HOP.perUnit, HOP.min), HOP.max)
    const top = Math.min(here.y, to.y) - HOP.clear * DOT.size
    const rise = Math.sqrt(2 * (here.y - top))
    const drop = Math.sqrt(2 * (to.y - top))
    const g = ((rise + drop) / flight) ** 2
    const hop: Hop = { from: here, to, crouches: now, leaves: now + HOP.crouch, lands: now + HOP.crouch + flight, g, up: rise * Math.sqrt(g), way: Math.sign(to.x - here.x) as -1 | 0 | 1 }
    now = hop.lands + HOP.settle + HOP.pause
    here = to
    return hop
  })
  return { hops, ends: now }
}

/** Down the word to its last letter; a moment there; and back to the i. */
const OUT = way(HOME, [K, R, A, END], SETS_OFF)
const BACK = way(END, [A, R, K, HOME], OUT.ends + TURNS)
const HOPS = [...OUT.hops, ...BACK.hops]
/** One round: there, back, and the rest on the i. */
export const ROUND = BACK.ends + REST
/** When the dot touches down in the first round, in seconds from the start, where, and how high its underside then is. For tests. */
export const LANDINGS = HOPS.map((hop) => ({ at: LEAD + hop.lands, x: hop.to.x, under: hop.to.y + DOT.size / 2 }))

/** How far a blink has shut an eye at `t`: 0 open, 1 shut. Each eye keeps its own uneven time. */
function blinking(t: number, who: number): number {
  let u = (t + who * 3.7) % BLINK_CYCLE
  for (const gap of BLINK_GAPS) {
    if (u < gap) return Math.sin(Math.PI * along(u, 0, BLINK))
    u -= gap
  }
  return 0
}

export function crowdStory() {
  function partsAt(t: number): Parts {
    const parts: Parts = {}
    const round = t < LEAD ? -1 : Math.floor((t - LEAD) / ROUND)
    const c = round < 0 ? -1 : (t - LEAD) % ROUND

    // ── The lockup, drawn once ──
    for (const [name, from] of STROKES) parts[name] = { dash: UNDRAWN * (1 - easeOut(along(t, from, STROKE_LASTS))) }
    const eyed = plop(t, MARK_EYES)
    parts['mark-eyes'] = { transform: size(eyed), opacity: popped(eyed) }
    parts['mark-lids'] = { transform: size(1, 1 - 0.9 * (t > 2 ? blinking(t, 7) : 0)) }
    parts['w-k-arms'] = { transform: size(easeOut(along(t, K_ARMS.from, K_ARMS.lasts)), 1) }

    // ── The dot ──
    const hop = HOPS.findLast((each) => c >= each.crouches)
    let at: Point = HOME
    let squash = 0
    let stretch = 0
    let spun = 0
    if (hop && c < hop.leaves) {
      // Gathering itself.
      at = hop.from
      squash = 0.22 * easeOut(along(c, hop.crouches, HOP.crouch))
    } else if (hop && c < hop.lands) {
      // In the air: across at one speed, up and down under one gravity.
      const since = c - hop.leaves
      const share = since / (hop.lands - hop.leaves)
      at = { x: hop.from.x + (hop.to.x - hop.from.x) * share, y: hop.from.y - hop.up * since + (hop.g * since * since) / 2 }
      // Longer the faster it rises or falls, and a small turn; both are over exactly as it lands.
      stretch = 0.2 * Math.min(Math.abs(hop.up - hop.g * since) / hop.up, 1) * Math.sin(Math.PI * share)
      spun = hop.way * 14 * Math.sin(Math.PI * share)
    } else if (hop) {
      // Landed: pressed flat for a moment, then one very small bounce, then still.
      const since = c - hop.lands
      const press = 0.06
      squash = 0.24 * Math.sin(Math.PI * along(since, 0, press * 2))
      const bounced = along(since, press, HOP.settle - press)
      at = { x: hop.to.x, y: hop.to.y - DOT.size * 0.09 * 4 * bounced * (1 - bounced) }
    }
    const flat = squash - stretch
    const landed = plop(t, DOT_IN)
    parts.dot = {
      // Pressed flat it is as much lower as it lost in height, so its underside stays where it stands.
      transform: `${across(at.x - HOME.x, at.y - HOME.y + Math.max(flat, 0) * 0.5 * DOT.size)} ${turn(spun)} ${size(landed * (1 + flat), landed * (1 - flat))}`,
      opacity: popped(landed),
    }
    // Resting on the i it has eyes for a moment, every other round.
    const sinceEyes = round % 2 === 1 ? c - BACK.ends - DOT_EYES.after : -1
    parts['dot-eyes'] = {
      opacity: Math.min(along(sinceEyes, 0, DOT_EYES.fade), 1 - along(sinceEyes, DOT_EYES.lasts, DOT_EYES.fade)),
      transform: size(1, 1 - 0.85 * Math.max(...DOT_EYES.blinks.map((blink) => Math.sin(Math.PI * along(sinceEyes, blink, BLINK))))),
    }
    // How much the dot holds the mark's eyes: all of it while it is on its way, none while it rests.
    const watched = Math.min(along(c, SETS_OFF - 0.1, 0.3), 1 - along(c, BACK.ends - 0.1, 0.5))
    const lookFrom = (eyes: Point) => {
      const far = Math.hypot(at.x - eyes.x, at.y - eyes.y) || 1
      return { x: ((at.x - eyes.x) / far) * watched, y: ((at.y - eyes.y) / far) * watched }
    }
    const big = lookFrom(MARK_EYES_AT)
    parts['mark-look'] = { transform: `translate(${n(big.x * selTiming.eyeFollowMax.x)}px, ${n(big.y * selTiming.eyeFollowMax.y)}px)` }

    return rounded(parts)
  }

  return { partsAt, still: STILL }
}

/**
 * The moment shown when nothing may move: the dot
 * has been down the word and back and rests on the i. No eye is half shut then; the
 * search for such a moment is bounded, and a near one is still fair to show.
 */
export const STILL = (() => {
  let t = LEAD + BACK.ends + 1.3
  for (let tries = 0; tries < 60 && blinking(t, 7) > 0.001; tries++) t += 0.05
  return Math.round(t * 100) / 100
})()
