import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from '@/lib/design/contrast'

const NAMES = [
  'bg', 'surface', 'line', 'fg', 'muted', 'subtle', 'accent', 'accent-ink', 'on-accent',
] as const

type Tokens = Record<string, string>

function readBlock(css: string, selector: string): Tokens {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const block = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`))
  if (!block) throw new Error(`No ${selector} block in tokens.css`)
  return Object.fromEntries(
    [...block[1].matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})\s*;/g)].map((m) => [m[1], m[2]]),
  )
}

const css = fs.readFileSync(path.join(process.cwd(), 'styles/tokens.css'), 'utf8')
const themes: Record<string, Tokens> = {
  dark: readBlock(css, ':root'),
  light: readBlock(css, '.light'),
}

describe.each(Object.entries(themes))('%s theme tokens', (_name, tokens) => {
  it('defines exactly the nine colour tokens', () => {
    expect(Object.keys(tokens).sort()).toEqual([...NAMES].sort())
  })

  it.each(['fg', 'muted', 'subtle', 'accent-ink'])('%s is readable on bg and surface', (name) => {
    expect(contrastRatio(tokens[name], tokens.bg)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(tokens[name], tokens.surface)).toBeGreaterThanOrEqual(4.5)
  })

  it('on-accent is readable on accent', () => {
    expect(contrastRatio(tokens['on-accent'], tokens.accent)).toBeGreaterThanOrEqual(4.5)
  })
})

describe('accent', () => {
  it('is the same fill in both themes', () => {
    expect(themes.dark.accent).toBe(themes.light.accent)
  })
})
