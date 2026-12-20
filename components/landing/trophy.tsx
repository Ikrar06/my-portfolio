import { useId, type CSSProperties } from 'react'

/** Rounded to a tenth, so the drawing is the same on the server and in the browser. */
const r = (value: number) => Math.round(value * 10) / 10

/** Where the laurel runs: an arc around the cup, from beside the stand up to the height of the rim. */
const ARC = { x: 80, y: 62, radius: 60, from: 118, to: 202 }

type Leaf = { x: number; y: number; turn: number; length: number; width: number; place: number }

/**
 * The left branch of the laurel, from its foot to its tip: pairs of pointed
 * leaves, one on each side of the stem, every leaf pointing on towards the
 * tip and only a little smaller than the pair below it, so the tip stays full, and a single leaf closing
 * the tip. The right branch is its mirror.
 */
const LEFT_LEAVES: ReadonlyArray<Leaf> = (() => {
  const pairs = 5
  const spread = (38 * Math.PI) / 180
  const at = (step: number) => {
    const angle = ((ARC.from + (ARC.to - ARC.from) * step) * Math.PI) / 180
    const tangent = { x: -Math.sin(angle), y: Math.cos(angle) }
    const outward = { x: Math.cos(angle), y: Math.sin(angle) }
    const base = { x: ARC.x + ARC.radius * Math.cos(angle), y: ARC.y + ARC.radius * Math.sin(angle) }
    return { tangent, outward, base }
  }
  const towards = (tangent: { x: number; y: number }, side: { x: number; y: number }, lean: number) =>
    r((Math.atan2(tangent.y * Math.cos(lean) + side.y * Math.sin(lean), tangent.x * Math.cos(lean) + side.x * Math.sin(lean)) * 180) / Math.PI)
  const leaves = Array.from({ length: pairs }, (_, pair) => {
    // The last pair sits just under the tip, so the tip closes like a bud and no bare stem shows.
    const { tangent, outward, base } = at((pair + 0.5) / (pairs + 0.1))
    const length = r(16.5 - pair * 0.7)
    const inward = { x: -outward.x, y: -outward.y }
    return [
      { x: r(base.x), y: r(base.y), turn: towards(tangent, outward, spread), length, width: 0.3, place: pair },
      { x: r(base.x), y: r(base.y), turn: towards(tangent, inward, spread), length: r(length * 0.94), width: 0.3, place: pair },
    ]
  }).flat()
  const tip = at(1)
  return [...leaves, { x: r(tip.base.x), y: r(tip.base.y), turn: towards(tip.tangent, tip.outward, 0), length: 14, width: 0.36, place: pairs }]
})()

const LEAVES: ReadonlyArray<Leaf> = [...LEFT_LEAVES, ...LEFT_LEAVES.map((leaf) => ({ ...leaf, x: r(160 - leaf.x), turn: r(180 - leaf.turn) }))]

/** A pointed leaf from its base at the stem to its tip, along the x axis, as wide as the given share of its length. */
const leafPath = (length: number, ratio: number) => {
  const width = r(length * ratio)
  const half = r(length / 2)
  return `M0 0Q${half} ${-width} ${length} 0Q${half} ${width} 0 0Z`
}

/** The stems, under their leaves. */
const BRANCHES = (() => {
  const point = (degrees: number) => [r(ARC.x + ARC.radius * Math.cos((degrees * Math.PI) / 180)), r(ARC.y + ARC.radius * Math.sin((degrees * Math.PI) / 180))]
  const [fromX, fromY] = point(ARC.from)
  const [toX, toY] = point(ARC.to)
  return [`M${fromX} ${fromY}A${ARC.radius} ${ARC.radius} 0 0 1 ${toX} ${toY}`, `M${r(160 - fromX)} ${fromY}A${ARC.radius} ${ARC.radius} 0 0 0 ${r(160 - toX)} ${toY}`]
})()

/** The burst as the cup lands: how far each piece flies, how much it turns, its shape and its colour. */
const CONFETTI: ReadonlyArray<{ dx: number; dy: number; turn: number; shape: 'strip' | 'dot' | 'spark'; tone: 'signal' | 'fg' | 'deep' }> = [
  { dx: -62, dy: -34, turn: -220, shape: 'strip', tone: 'signal' },
  { dx: -44, dy: -52, turn: 160, shape: 'dot', tone: 'fg' },
  { dx: -22, dy: -60, turn: -300, shape: 'strip', tone: 'deep' },
  { dx: 6, dy: -64, turn: 240, shape: 'spark', tone: 'signal' },
  { dx: 28, dy: -58, turn: -180, shape: 'strip', tone: 'fg' },
  { dx: 50, dy: -46, turn: 260, shape: 'dot', tone: 'signal' },
  { dx: 66, dy: -26, turn: -140, shape: 'strip', tone: 'signal' },
  { dx: -70, dy: -8, turn: 200, shape: 'spark', tone: 'deep' },
  { dx: 72, dy: 0, turn: -260, shape: 'dot', tone: 'fg' },
  { dx: -36, dy: -40, turn: 320, shape: 'dot', tone: 'signal' },
  { dx: 38, dy: -30, turn: -320, shape: 'strip', tone: 'deep' },
  { dx: -12, dy: -46, turn: 120, shape: 'dot', tone: 'signal' },
  { dx: 16, dy: -42, turn: -120, shape: 'strip', tone: 'signal' },
  { dx: 58, dy: -60, turn: 300, shape: 'spark', tone: 'fg' },
]

const SPARK = 'M0 -6C0.7 -1.9 1.9 -0.7 6 0C1.9 0.7 0.7 1.9 0 6C-0.7 1.9 -1.9 0.7 -6 0C-1.9 -0.7 -0.7 -1.9 0 -6Z'
/** Two sparkles, one over each branch's tip, as a mirror of each other. */
const SPARKS = [
  [36, 12],
  [124, 12],
] as const
const BOWL = 'M52 22H108V44C108 60.6 95.5 74 80 74C64.5 74 52 60.6 52 44Z'

const at = (place: number) => ({ '--place': place }) as CSSProperties

/**
 * First place, drawn in the site's shapes: an orange cup with the number one
 * on it in ink, on a stand in the colour of the text, inside a laurel. It
 * plays once, as its plaque is let in (styles/work.css, "Award plaque"): the
 * cup drops in and settles, the laurel grows leaf by leaf from the foot up,
 * the one is written, a burst of confetti leaves the cup, three sparkles come
 * out and a light passes over the bowl. After that it is still, and its still
 * picture is the finished one. A picture of the words beside it, so a screen
 * reader skips it.
 */
export function AwardTrophy() {
  const bowl = `award-bowl-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  return (
    <svg viewBox="0 0 160 124" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={bowl}>
          <path d={BOWL} />
        </clipPath>
      </defs>
      <g className="laurel">
        {BRANCHES.map((d) => (
          <path key={d} className="laurel-branch" d={d} pathLength={1} />
        ))}
        {LEAVES.map((leaf, place) => (
          <g key={place} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.turn})`}>
            <path className="laurel-leaf" style={at(leaf.place)} d={leafPath(leaf.length, leaf.width)} />
          </g>
        ))}
      </g>
      <g className="confetti">
        {CONFETTI.map((piece, place) => (
          <g key={place} transform="translate(80 30)">
            <g className={`confetti-piece confetti-${piece.tone}`} style={{ '--dx': `${piece.dx}px`, '--dy': `${piece.dy}px`, '--turn': `${piece.turn}deg` } as CSSProperties}>
              {piece.shape === 'strip' ? <rect x="-2" y="-4.5" width="4" height="9" rx="1" /> : piece.shape === 'dot' ? <circle r="2.6" /> : <path d={SPARK} transform="scale(0.55)" />}
            </g>
          </g>
        ))}
      </g>
      <g className="award-cup">
        <path className="award-handle" d="M53 30H43C39.5 30 37.5 33.5 38.6 36.8C41.5 46 47.5 51.5 56 53" />
        <path className="award-handle" d="M107 30H117C120.5 30 122.5 33.5 121.4 36.8C118.5 46 112.5 51.5 104 53" />
        <path className="award-bowl" d={BOWL} />
        <rect className="award-rim" x="48" y="17" width="64" height="8" rx="4" />
        <path className="award-gleam" d="M60 30V43C60 51 62.6 57.6 67 62" />
        <g clipPath={`url(#${bowl})`}>
          <g transform="rotate(20 80 48)">
            <rect className="award-shine" x="40" y="0" width="10" height="100" />
          </g>
        </g>
        <path className="award-one" d="M74.5 37L81.5 32.5V60" pathLength={1} />
        <path className="award-stem" d="M80 74V89" />
        <ellipse className="award-stand" cx="80" cy="81" rx="7.5" ry="3" />
        <rect className="award-stand" x="62" y="88" width="36" height="9" rx="3" />
        <rect className="award-stand" x="54" y="96" width="52" height="12" rx="4" />
        <rect className="award-plate" x="70" y="99.5" width="20" height="5" rx="1.5" />
      </g>
      {SPARKS.map(([x, y], place) => (
        <g key={place} transform={`translate(${x} ${y})`}>
          <path className="award-spark" style={at(place)} d={SPARK} />
        </g>
      ))}
    </svg>
  )
}

/** The same cup, small and still, to stand before the words of a prize in a badge. */
export function TrophyGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="trophy-glyph">
      <path d="M4.5 2.5H11.5V5.6C11.5 7.8 9.9 9.4 8 9.4C6.1 9.4 4.5 7.8 4.5 5.6Z" fill="currentColor" />
      <path d="M4.6 3.8H2.9C3 5.6 3.8 6.6 5 6.9M11.4 3.8H13.1C13 5.6 12.2 6.6 11 6.9M8 9.4V11.6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="5" y="11.5" width="6" height="2.2" rx="0.8" fill="currentColor" />
    </svg>
  )
}
