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
  {
    // No digit, point or comma before it, so 186.67 (the Sel mark's width) is not the figure; LaTeX writes the sign as \%.
    pattern: /(?<![\d.,])86[.,]67\s*\\?%/,
    why: 'the ABSA figure 86.67% came from 15 hand-written headlines (as did 100% on negatives and 96.25% confidence); the result is 90.6% accuracy and 0.907 F1-macro on 2,916 validation pairs (ABSA.ipynb, owner 2026-12-15)',
  },
]

const ROOTS = ['app', 'components', 'lib', 'messages', 'content', 'data', 'cv']
const TEXT_FILE = /\.(tsx?|mdx?|json|css|tex)$/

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

/** The rule that bans a figure, found by the figure it names. */
const ruleFor = (figure: string) => FORBIDDEN.find(({ why }) => why.includes(figure))

describe('confirmed facts', () => {
  it('finds files to check', () => {
    expect(ROOTS.flatMap(walk).length).toBeGreaterThan(30)
  })

  it('checks the CV source as well', () => {
    expect(ROOTS.flatMap(walk)).toContain(path.join('cv', 'Ikrar-Gempur-Tirani-CV.tex'))
  })

  it('bans the ABSA accuracy that came from 15 hand-written headlines, in every way it is written', () => {
    const rule = ruleFor('86.67%')
    expect(rule).toBeDefined()
    for (const line of ['86.67% accuracy', 'akurasi 86,67%', 'achieving 86.67\\% accuracy', '86.67 % accuracy']) {
      expect(rule!.pattern.test(line), line).toBe(true)
    }
  })

  it('leaves alone a number that only ends in 86.67, such as the size of the Sel mark', () => {
    const rule = ruleFor('86.67%')!
    expect(rule.pattern.test('markSize: { w: 186.67, h: 149.33 },')).toBe(false)
    expect(rule.pattern.test('186.67%')).toBe(false)
    expect(fs.readFileSync(path.join('lib', 'brand', 'sel-geometry.ts'), 'utf8').split('\n').some((line) => rule.pattern.test(line))).toBe(false)
  })

  it('are not contradicted anywhere the site ships from', () => {
    expect(findViolations()).toEqual([])
  })
})
