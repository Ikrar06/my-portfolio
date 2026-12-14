/** Tracks that things in a scene roll along: cubic curves, and where and which way a place on one is. */
export type Point = { readonly x: number; readonly y: number }
export type Curve = readonly [Point, Point, Point, Point]
export const at = (x: number, y: number): Point => ({ x, y })

export function pointOn([a, b, c, d]: Curve, p: number): Point {
  const q = 1 - p
  const w = [q * q * q, 3 * q * q * p, 3 * q * p * p, p * p * p]
  return at(a.x * w[0] + b.x * w[1] + c.x * w[2] + d.x * w[3], a.y * w[0] + b.y * w[1] + c.y * w[2] + d.y * w[3])
}

/** Which way the track runs at a place on it, in degrees. */
export function headingOn([a, b, c, d]: Curve, p: number): number {
  const q = 1 - p
  const dx = q * q * (b.x - a.x) + 2 * q * p * (c.x - b.x) + p * p * (d.x - c.x)
  const dy = q * q * (b.y - a.y) + 2 * q * p * (c.y - b.y) + p * p * (d.y - c.y)
  return (Math.atan2(dy, dx) * 180) / Math.PI
}

export const pathOf = ([a, b, c, d]: Curve) => `M${a.x} ${a.y}C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`
