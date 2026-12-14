import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { BRAND } from '@/lib/brand/colors'
import { contrastRatio } from '@/lib/design/contrast'
import { dur, ease, stagger } from '@/lib/motion/tokens'

const css = fs.readFileSync(path.join(process.cwd(), 'styles/brand.css'), 'utf8')
const root = css.slice(css.indexOf(':root'), css.indexOf('}', css.indexOf(':root')))
const token = (name: string) => root.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim()

describe('brand tokens', () => {
  it('gives code that cannot read CSS the same colours', () => {
    for (const [name, hex] of Object.entries(BRAND)) {
      const cssName = name.replace(/([A-Z])/g, '-$1').replace(/(\d)/, '-$1').toLowerCase()
      expect(token(cssName), cssName).toBe(hex)
    }
  })

  it('times CSS and JavaScript motion from the same numbers', () => {
    for (const [name, seconds] of Object.entries(dur)) expect(token(`dur-${name}`)).toBe(`${seconds * 1000}ms`)
    expect(token('stagger')).toBe(`${stagger.base * 1000}ms`)
    expect(token('ease-out')).toBe(`cubic-bezier(${ease.out.join(', ')})`)
    expect(token('ease-in-out')).toBe(`cubic-bezier(${ease.inOut.join(', ')})`)
    expect(token('ease-exit')).toBe(`cubic-bezier(${ease.exit.join(', ')})`)
    expect(token('ease-back')).toBe(`cubic-bezier(${ease.back.join(', ')})`)
  })

  it.each([
    ['ink', 'paper'], ['ink', 'white'], ['ink', 'signal'], ['stone', 'paper'], ['stone', 'white'],
    ['stoneOnInk', 'ink'], ['stoneOnInk', 'ink2'], ['signalDeep', 'paper'], ['signal', 'ink'],
  ] as const)('%s is readable as text on %s', (text, ground) => {
    expect(contrastRatio(BRAND[text], BRAND[ground])).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps the new role tokens away from the site until phase 2', () => {
    for (const role of ['bg', 'fg', 'surface', 'accent', 'line', 'text-display']) expect(token(role), role).toBeUndefined()
  })
})
