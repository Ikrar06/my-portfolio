import { dur, ease, selTiming } from '@/lib/motion/tokens'

const { glance: TIMES, eyesHold } = selTiming
const { x: X, y: Y } = TIMES.reach
const bezier = `cubic-bezier(${ease.out.join(', ')})`

/** The two looks of a turn, in grid units, so they grow and shrink with the brackets: left and right, or up and down, in turns. */
export const looks = (turn: number) => (turn % 2 === 0 ? [{ x: -X, y: 0 }, { x: X, y: 0 }] : [{ x: 0, y: -Y }, { x: 0, y: Y }])

/** Seconds from the start of a turn: each look is reached with a short move and held. */
const first = TIMES.rest
const second = first + dur.base + TIMES.hold
const back = second + dur.base + TIMES.hold
/** When the eyes, ahead again, blink. */
export const BLINK_AT = back + dur.base + dur.instant

const to = ({ x, y }: { x: number; y: number }) => `translate(${x}px, ${y}px)`

/** Where the eyes are through a turn: ahead, the first look, the second, ahead. Every move eases out. */
export function glanceFrames(turn: number): Keyframe[] {
  const ahead = to({ x: 0, y: 0 })
  const [one, two] = looks(turn).map(to)
  const at = (seconds: number) => seconds / eyesHold
  return [
    { offset: 0, transform: ahead },
    { offset: at(first), transform: ahead, easing: bezier },
    { offset: at(first + dur.base), transform: one },
    { offset: at(second), transform: one, easing: bezier },
    { offset: at(second + dur.base), transform: two },
    { offset: at(back), transform: two, easing: bezier },
    { offset: at(back + dur.base), transform: ahead },
    { offset: 1, transform: ahead },
  ]
}

/** Plays the looks of a turn on `gaze` after `delay` seconds. Stopped half-way, the eyes turn back ahead. */
export function playGlance(gaze: SVGGElement, turn: number, delay: number): () => void {
  if (typeof gaze.animate !== 'function') return () => {}
  const play = gaze.animate(glanceFrames(turn), { duration: eyesHold * 1000, delay: delay * 1000 })
  return () => {
    const midway = play.playState === 'running' ? getComputedStyle(gaze).transform : 'none'
    play.cancel()
    if (midway !== 'none') gaze.animate([{ transform: midway }, { transform: 'none' }], { duration: dur.base * 1000, easing: bezier })
  }
}
