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

  it('are never tied to the scroll position: an image resolves once when it arrives, where arrival is in force', () => {
    expect(css).not.toContain('animation-timeline: view()')
    const rule = css.indexOf('html[data-motion] [data-resolve][data-seen]')
    expect(rule).toBeGreaterThan(-1)
    expect(css.slice(rule, rule + 200)).toMatch(/animation: dither-in \d+ms step-end both/)
  })
})
