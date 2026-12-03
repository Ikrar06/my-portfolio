import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DITHER_TILES, ditherTiles } from '@/lib/dither/tiles'

const css = fs.readFileSync('styles/globals.css', 'utf8')

describe('the dither tiles in the stylesheet', () => {
  it('are the eight Bayer tiles of rising density the code draws, so the stylesheet cannot drift from them', () => {
    ditherTiles().forEach((mask, index) => {
      expect(css, `--dither-${index + 1}`).toContain(`--dither-${index + 1}: ${mask};`)
    })
    expect(css).not.toContain(`--dither-${DITHER_TILES + 1}:`)
  })

  it('are never tied to the scroll position: an image resolves once when it arrives, where arrival is in force', () => {
    expect(css).not.toContain('animation-timeline: view()')
    const rule = css.indexOf('html[data-motion] [data-resolve][data-seen]')
    expect(rule).toBeGreaterThan(-1)
    expect(css.slice(rule, rule + 200)).toMatch(/animation: dither-in \d+ms step-end both/)
  })
})
