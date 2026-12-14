/**
 * The measures of the closing band's scene, in a frame of `FRAME.w` by
 * `FRAME.h` units (y downwards; everything stands well inside it, because its
 * edges fade out), and the way its paper plane flies: out of the
 * letter's send button, level as the sign on it, then up and over and down to
 * where the answer appears. The way is worked out once as a row of points and read back by how
 * far along it the plane is, so the plane and the trail it leaves always agree.
 */
type Point = { x: number; y: number }
type Box = { x: number; y: number; w: number; h: number; r: number }

/** What a layout is given: its frame, where the letter and the answer stand, how the plane bends on its way, and where the pointer comes from. */
type Plan = {
  frame: { w: number; h: number }
  card: Box
  bubble: Box
  /** The two handles of the curve between the button and the landing. */
  bend: (from: Point, to: Point) => readonly [Point, Point]
  pointerFrom: Point
}

const SAMPLES = 240
const OUTLINE = 96
/** The paper plane, pointing right, its middle at 0, 0. */
const PLANE: readonly Point[] = [
  { x: 9, y: 0 },
  { x: -8, y: 6.5 },
  { x: -4.5, y: 0 },
  { x: -8, y: -6.5 },
]

/** A closed outline cut into `OUTLINE` points, evenly spaced along it. */
function evenly(outline: readonly Point[]): Point[] {
  const closed = [...outline, outline[0]]
  const sums = closed.reduce<number[]>((all, point, index) => [...all, index === 0 ? 0 : all[index - 1] + Math.hypot(point.x - closed[index - 1].x, point.y - closed[index - 1].y)], [])
  const whole = sums[sums.length - 1]
  return Array.from({ length: OUTLINE }, (_, index) => {
    const at = (whole * index) / OUTLINE
    const next = Math.max(sums.findIndex((sum) => sum > at), 1)
    const share = (at - sums[next - 1]) / (sums[next] - sums[next - 1] || 1)
    return { x: closed[next - 1].x + (closed[next].x - closed[next - 1].x) * share, y: closed[next - 1].y + (closed[next].y - closed[next - 1].y) * share }
  })
}

const PLANE_POINTS = evenly(PLANE)

/** Every measure of one layout, worked out from its plan. */
function measure({ frame: FRAME, card: CARD, bubble: BUBBLE, bend, pointerFrom }: Plan) {
  /** Where the lines of the letter are typed, one under another: the top of each. */
  const LINES = [44, 56, 68, 80].map((y) => ({ x: CARD.x + 14, y: CARD.y + y }))
  const BUTTON = { x: CARD.x + 90, y: CARD.y + 94, w: 40, h: 17 }
  const BUTTON_AT = { x: BUTTON.x + BUTTON.w / 2, y: BUTTON.y + BUTTON.h / 2 }
  const BUBBLE_AT = { x: BUBBLE.x + BUBBLE.w / 2, y: BUBBLE.y + BUBBLE.h / 2 }
  /** Where the two lines of the answer stand. */
  const REPLY = [17, 30].map((y) => ({ x: BUBBLE.x + 13, y: BUBBLE.y + y }))
  /** Where the plane comes down: at the bubble's left side, half way up. The bubble bursts out of there to the right. */
  const LANDING = { x: BUBBLE.x + 12, y: BUBBLE_AT.y }
  /** What the bubble bursts out of and is stretched about: the middle of its left side. */
  const ANCHOR = { x: BUBBLE.x, y: BUBBLE_AT.y }
  /** The way: one curve from the button, straight out the way its sign points, round to the bubble's left side. */
  const WAY: readonly [Point, Point, Point, Point] = [BUTTON_AT, ...bend(BUTTON_AT, LANDING), LANDING]

  function wayAt(u: number): Point {
    const v = 1 - u
    const [a, b, c, d] = WAY
    return { x: v * v * v * a.x + 3 * v * v * u * b.x + 3 * v * u * u * c.x + u * u * u * d.x, y: v * v * v * a.y + 3 * v * v * u * b.y + 3 * v * u * u * c.y + u * u * u * d.y }
  }
  const POINTS = Array.from({ length: SAMPLES + 1 }, (_, index) => wayAt(index / SAMPLES))
  const LENGTHS = POINTS.reduce<number[]>((sums, point, index) => {
    const before = POINTS[index - 1]
    return [...sums, index === 0 ? 0 : sums[index - 1] + Math.hypot(point.x - before.x, point.y - before.y)]
  }, [])
  const WHOLE = LENGTHS[SAMPLES]
  /** The trail as a path. */
  const FLIGHT_D = POINTS.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join('')

  /** Where the plane is when it has flown `share` of the way (0 to 1), and where it points, in degrees. */
  function flightAt(share: number): Point & { angle: number } {
    const flown = Math.min(Math.max(share, 0), 1) * WHOLE
    let low = 0
    let high = SAMPLES
    // A halving search over the samples: eight rounds at most.
    for (let round = 0; round < 10 && high - low > 1; round++) {
      const middle = (low + high) >> 1
      if (LENGTHS[middle] <= flown) low = middle
      else high = middle
    }
    // Read back as a place on the curve itself, and the curve's own direction there: no corners.
    const u = (low + (flown - LENGTHS[low]) / (LENGTHS[high] - LENGTHS[low] || 1)) / SAMPLES
    const v = 1 - u
    const [a, b, c, d] = WAY
    const dx = 3 * v * v * (b.x - a.x) + 6 * v * u * (c.x - b.x) + 3 * u * u * (d.x - c.x)
    const dy = 3 * v * v * (b.y - a.y) + 6 * v * u * (c.y - b.y) + 3 * u * u * (d.y - c.y)
    return { ...wayAt(u), angle: (Math.atan2(dy, dx) * 180) / Math.PI }
  }

  /** A quarter of a circle about `cx`, `cy` from `from` degrees on, in small steps. */
  const corner = (cx: number, cy: number, from: number): Point[] =>
    Array.from({ length: 9 }, (_, step) => {
      const angle = ((from + (90 * step) / 8) * Math.PI) / 180
      return { x: cx + BUBBLE.r * Math.cos(angle), y: cy + BUBBLE.r * Math.sin(angle) }
    })
  const w = BUBBLE.w / 2
  const h = BUBBLE.h / 2
  const r = BUBBLE.r
  /** The bubble round its middle, from its rightmost point: down, along the bottom, up the left and back along the top. */
  const SPEECH_POINTS = evenly([{ x: w, y: 0 }, ...corner(w - r, h - r, 0), ...corner(-w + r, h - r, 90), ...corner(-w + r, -h + r, 180), ...corner(w - r, -h + r, 270)])

  /**
   * The plane becomes the answer: one outline that is the plane at 0 and the
   * answer's bubble, a rounded box, at 1. Both are walked round the same way
   * from their rightmost point and cut into the same number of points, so
   * that each point of the one has a point of the other to go to.
   *
   * `become` is how far from plane (0) to bubble (1). As a plane its middle is
   * at `at`, it is `grown` times its size and points `angle` degrees. As the
   * bubble it stands where the bubble stands, `wide` and `high` times its own
   * size, measured from the middle of its left side: that side stays where it
   * is and the rest bursts out of it.
   */
  function outlineAt(at: Point, become: number, angle: number, grown: number, wide = 1, high = 1): string {
    const turned = (angle * Math.PI) / 180
    const cos = Math.cos(turned) * grown
    const sin = Math.sin(turned) * grown
    return (
      PLANE_POINTS.map((plane, index) => {
        const speech = SPEECH_POINTS[index]
        const px = (at.x + plane.x * cos - plane.y * sin) * (1 - become) + (ANCHOR.x + (speech.x + BUBBLE.w / 2) * wide) * become
        const py = (at.y + plane.x * sin + plane.y * cos) * (1 - become) + (ANCHOR.y + speech.y * high) * become
        return `${index === 0 ? 'M' : 'L'}${px.toFixed(2)} ${py.toFixed(2)}`
      }).join('') + 'Z'
    )
  }

  return { FRAME, CARD, LINES, BUTTON, BUTTON_AT, BUBBLE, BUBBLE_AT, REPLY, LANDING, ANCHOR, POINTER_FROM: pointerFrom, FLIGHT_LENGTH: WHOLE, FLIGHT_D, flightAt, outlineAt }
}

/**
 * The two layouts. `wide` stands beside the band's words, no taller than they
 * are: the letter on the left, the answer on the right, the plane up and over.
 * `tall` is the phone's, where the scene stands over the words and has the
 * column's whole width: the letter above, the answer under it to the right,
 * and the plane swings out and comes back down to it. The letter and the
 * answer are the same size in both, so on a phone they are drawn larger.
 */
export const LAYOUTS = {
  wide: measure({
    frame: { w: 500, h: 156 },
    card: { x: 44, y: 18, w: 140, h: 120, r: 10 },
    bubble: { x: 370, y: 42, w: 86, h: 52, r: 13 },
    bend: (from) => [
      { x: from.x + 122, y: from.y + 2 },
      { x: from.x + 88, y: 28 },
    ],
    pointerFrom: { x: 252, y: 152 },
  }),
  tall: measure({
    frame: { w: 300, h: 284 },
    card: { x: 34, y: 30, w: 140, h: 120, r: 10 },
    bubble: { x: 176, y: 198, w: 86, h: 52, r: 13 },
    bend: (from, to) => [
      { x: from.x + 140, y: from.y + 6 },
      { x: to.x - 124, y: to.y - 8 },
    ],
    pointerFrom: { x: 236, y: 196 },
  }),
} as const

export type Layout = keyof typeof LAYOUTS

/** The wide layout by name, as the tests and the lockup's neighbours read it. */
export const { FRAME, CARD, LINES, BUTTON, BUTTON_AT, BUBBLE, BUBBLE_AT, REPLY, LANDING, ANCHOR, FLIGHT_LENGTH, FLIGHT_D, flightAt, outlineAt } = LAYOUTS.wide
