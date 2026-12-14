import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from '@/lib/design/contrast'

const css = fs.readFileSync(path.join(process.cwd(), 'styles/brand.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** Every rule outside a media query, in order: its selectors and what it declares. */
const rules = [...css.matchAll(/(?:^|\n)([^\s@{}][^{}]*?)\s*\{([^{}]*)\}/g)].map(([, selectors, body]) => ({
  selectors: selectors.split(',').map((selector) => selector.trim()),
  values: Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()])),
}))

/** The tokens on a ground in a theme: what applies to the root, then to the block, the more specific last. */
function tokensOn(ground: string | null, dark: boolean): Record<string, string> {
  const root = [':root', ...(dark ? ['.dark'] : [])]
  const block = ground ? ['[data-ground]', `[data-ground='${ground}']`] : []
  const inDark = ground && dark ? [`.dark [data-ground='${ground}']`] : []
  return [root, block, inDark].reduce<Record<string, string>>(
    (tokens, level) => rules.filter((rule) => rule.selectors.some((selector) => level.includes(selector))).reduce((all, rule) => ({ ...all, ...rule.values }), tokens),
    {},
  )
}

const hex = (tokens: Record<string, string>, name: string): string => {
  const value = tokens[name]
  const reference = value?.match(/^var\(--([\w-]+)\)$/)?.[1]
  return reference ? hex(tokens, reference) : value
}

const GROUNDS = [null, 'page', 'contrast', 'raised', 'surface', 'signal', 'paper', 'white', 'ink'] as const
const CASES = GROUNDS.flatMap((ground) => [false, true].map((dark) => [ground ?? 'the page itself', dark ? 'dark' : 'light', tokensOn(ground, dark)] as const))

describe.each(CASES)('on %s in the %s theme', (ground, _theme, tokens) => {
  it.each(['fg', 'fg-muted', 'muted', 'subtle', 'accent-text', 'accent-ink'])('--%s is readable', (name) => {
    expect(contrastRatio(hex(tokens, name), hex(tokens, 'bg'))).toBeGreaterThanOrEqual(4.5)
  })

  it('what is written on the accent is readable', () => {
    expect(contrastRatio(hex(tokens, 'on-accent'), hex(tokens, 'accent'))).toBeGreaterThanOrEqual(4.5)
  })

  it('text on a raised surface is readable', () => {
    expect(contrastRatio(hex(tokens, 'fg'), hex(tokens, 'surface'))).toBeGreaterThanOrEqual(4.5)
  })

  it('draws the brackets of Sel in a colour that shows', () => {
    expect(hex(tokens, 'mark-bracket')).toBe(ground === 'signal' ? '#0E0E0E' : '#FF5A1F')
  })
})

describe('the grounds of the landing page', () => {
  const ground = (name: string, dark: boolean) => hex(tokensOn(name, dark), 'bg')

  it('trade ink and paper in the dark, and keep signal', () => {
    expect([ground('page', false), ground('contrast', false), ground('raised', false), ground('signal', false)]).toEqual(['#F4F1EA', '#0E0E0E', '#FFFFFF', '#FF5A1F'])
    expect([ground('surface', false), ground('surface', true)]).toEqual(['#FFFFFF', '#1A1917'])
    expect([ground('page', true), ground('contrast', true), ground('raised', true), ground('signal', true)]).toEqual(['#0E0E0E', '#F4F1EA', '#F4F1EA', '#FF5A1F'])
  })
})
