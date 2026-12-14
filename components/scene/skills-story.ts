import { n, popped, rounded, size, type Parts } from '@/lib/scene/draw'
import { along, give, plop } from '@/lib/scene/shape'

/**
 * How the skills arrive, once: the lowest block falls first and each of the
 * others lands on the one below, which gives a little under it; then the
 * chips of every block plop in one after another. All of it is over in less
 * than a second and a half, and nothing moves after that.
 */
export type SkillsInput = { /** How many chips each block holds, from the top block down. */ blocks: readonly number[] }

const FALL = { from: 0.08, apart: 0.07, lasts: 0.3, height: 56 } as const
/** How flat a block is pressed by its own landing, and by one that lands on it. */
const PRESS = { own: 0.07, under: 0.025 } as const
const CHIP = { after: 0.02, apart: 0.025, lasts: 0.3 } as const

export function skillsStory({ blocks }: SkillsInput) {
  const landsAt = (block: number) => FALL.from + (blocks.length - 1 - block) * FALL.apart + FALL.lasts
  const ends = landsAt(0) + CHIP.after + Math.max(...blocks, 1) * CHIP.apart + CHIP.lasts

  function partsAt(time: number): Parts {
    const parts: Parts = {}
    blocks.forEach((chips, block) => {
      const lands = landsAt(block)
      const fallen = along(time, lands - FALL.lasts, FALL.lasts)
      const pressed = give(time, lands) * PRESS.own + (block > 0 ? give(time, landsAt(block - 1)) * PRESS.under : 0)
      parts[`block-${block}`] = {
        // A fall gathers speed: slow off the mark, fastest as it lands.
        transform: `translate(0px, ${n(-FALL.height * (1 - fallen * fallen))}px) ${size(1 + pressed * 0.2, 1 - pressed)}`,
        opacity: popped(fallen),
      }
      for (let chip = 0; chip < chips; chip += 1) {
        const grown = plop(time, lands + CHIP.after + chip * CHIP.apart, CHIP.lasts)
        parts[`chip-${block}-${chip}`] = { transform: size(grown), opacity: popped(grown) }
      }
    })
    return rounded(parts)
  }

  return { partsAt, still: ends, ends }
}
