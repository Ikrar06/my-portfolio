import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Facts the owner confirmed (design doc, section 6). The site must never
 * contradict them, so the wrong forms are forbidden in everything it ships.
 */
const FORBIDDEN: ReadonlyArray<{ pattern: RegExp; why: string }> = [
  { pattern: /uniai/i, why: 'the product name must not appear; say "the RAG assistant at Pokja AI, LTDKA"' },
  { pattern: /GPA[^\n]{0,12}3\.9[12]\b/i, why: 'the GPA is 3.93' },
  {
    pattern: /\bDSITD\b(?![^\n]{0,20}(until|sampai))/,
    why: 'the unit is LTDKA now; DSITD may only appear as "DSITD until July 2026" (Indonesian: "DSITD sampai Juli 2026")',
  },
  { pattern: /\bTeam 2\b|three-team/i, why: 'do not describe the team structure' },
  { pattern: /7,580/, why: 'the trust simulation has 1,200 + 530 + 6,000 = 7,730 agents' },
  { pattern: /June 2025\s*[–-]\s*March 2026|duration: "10 months"/, why: 'the Cirebon Kuring work ran from June 2025 to January 2026 (8 months)' },
  { pattern: /February to June 2026/, why: 'the ICONNET internship ran from February to April 2026, as the CV says (owner, 2026-11-28)' },
  { pattern: /\b(five|5)\+? years (in|of) design|lima tahun/i, why: 'no source states how many years he spent in design; do not put a number on it' },
]

const ROOTS = ['app', 'components', 'lib', 'messages', 'content', 'data']
const TEXT_FILE = /\.(tsx?|mdx?|json|css)$/

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return walk(full)
    return TEXT_FILE.test(entry.name) ? [full] : []
  })
}

function findViolations(): string[] {
  return ROOTS.flatMap(walk).flatMap((file) =>
    fs.readFileSync(file, 'utf8').split('\n').flatMap((line, index) =>
      FORBIDDEN.filter(({ pattern }) => pattern.test(line)).map(
        ({ why }) => `${file}:${index + 1} — ${why}`,
      ),
    ),
  )
}

describe('confirmed facts', () => {
  it('finds files to check', () => {
    expect(ROOTS.flatMap(walk).length).toBeGreaterThan(30)
  })

  it('are not contradicted anywhere the site ships from', () => {
    expect(findViolations()).toEqual([])
  })
})
