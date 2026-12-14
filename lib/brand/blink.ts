import { SEL } from '@/lib/brand/sel-geometry'
import { ease, selTiming } from '@/lib/motion/tokens'

const SHUT = `scaleY(${SEL.eyeBlinkH / SEL.eye.h})`

/** One blink of a pair of eyes: from open to nearly shut and back. */
export const blink = (lids: SVGGElement) =>
  lids.animate?.([{ transform: 'none' }, { transform: SHUT }, { transform: 'none' }], { duration: selTiming.blink * 1000, easing: `cubic-bezier(${ease.inOut.join()})` })
