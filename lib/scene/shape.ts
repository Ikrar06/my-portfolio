import { cubicBezier } from 'motion/react'
import { ease, sceneTiming } from '@/lib/motion/tokens'

/**
 * The movements every scene is built from. Each is a plain function of time,
 * so a scene can be drawn at any moment without having played up to it.
 */
export const easeOut = cubicBezier(...ease.out)
export const easeInOut = cubicBezier(...ease.inOut)
export const easeExit = cubicBezier(...ease.exit)

export const clamp = (value: number) => Math.min(1, Math.max(0, value))
export const mix = (from: number, to: number, share: number) => from + (to - from) * share

/** How far along, from 0 to 1, something is that starts at `start` and takes `duration`. */
export const along = (t: number, start: number, duration: number) => clamp((t - start) / duration)

/** From rest to rest the way a weight goes: no sudden start, no sudden stop, never hurried in between. */
export const swing = (share: number) => (1 - Math.cos(Math.PI * clamp(share))) / 2

/** Sizes a plop goes through, and when: past its size, a little under it, then there. */
const PLOP = [
  [0, 0],
  [0.45, 1.15],
  [0.75, 0.95],
  [1, 1],
] as const

/** The size of something that appears at `start`: nothing before, whole after. */
export function plop(t: number, start: number, duration: number = sceneTiming.plop): number {
  const p = along(t, start, duration)
  const next = PLOP.findIndex(([at]) => p <= at)
  if (next <= 0) return 0
  const [from, size] = PLOP[next - 1]
  const [to, then] = PLOP[next]
  const share = (p - from) / (to - from)
  // Out of nothing it shoots up; between the two later sizes it swings.
  return mix(size, then, next === 1 ? easeOut(share) : swing(share))
}

/**
 * The give of something that was hit at `at`, as a swing that dies away: 0
 * before, then up to 1 as it is pressed flat, below 0 as it stretches back.
 */
export function give(t: number, at: number): number {
  const since = t - at
  if (since <= 0) return 0
  const { k, turns } = sceneTiming.squash
  return Math.exp(-k * since) * Math.sin(2 * Math.PI * turns * since) * 1.6
}

/** Flattened by `amount`, it grows as much wider as it loses height. */
export const squashed = (amount: number) => ({ sx: 1 / (1 - amount), sy: 1 - amount })

/** Never quite still: a slow rise and fall of `size` pixels, out of step with its neighbours by `phase`. */
export const bob = (t: number, size: number, period: number, phase = 0) => size * Math.sin(2 * Math.PI * (t / period + phase))
