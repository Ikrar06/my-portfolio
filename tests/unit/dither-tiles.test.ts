import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { WIPE_STEPS, wipeMasks } from '@/lib/theme/transition'

const css = fs.readFileSync('styles/globals.css', 'utf8')

describe('the dither tiles in the stylesheet', () => {
  it('are the same eight Bayer masks the theme change uses, so the two effects cannot drift apart', () => {
    wipeMasks().forEach((mask, index) => {
      expect(css, `--dither-${index + 1}`).toContain(`--dither-${index + 1}: ${mask};`)
    })
    expect(css).not.toContain(`--dither-${WIPE_STEPS + 1}:`)
  })

  it('are only animated where the browser can tie them to scrolling and the person has not asked for less motion', () => {
    const guard = css.indexOf('@supports (animation-timeline: view())')
    expect(guard).toBeGreaterThan(-1)
    expect(css.indexOf('animation-timeline: view()', guard + 40)).toBeGreaterThan(guard)
    expect(css.slice(guard, guard + 400)).toMatch(/prefers-reduced-motion: no-preference/)
  })
})
