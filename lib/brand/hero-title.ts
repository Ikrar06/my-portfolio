import type { Locale } from '@/i18n/routing'

/**
 * The words that take turns between the brackets in the headline, the same in
 * both languages (owner, 2026-12-14). The first one is part of the headline as
 * it is written in messages/*.json, and the only one a screen reader, a search
 * engine or a person who asked for less motion is given.
 */
export const HERO_WORDS = ['AI', 'retrieval', 'NLP', 'vision'] as const

/** A run of words that stays on one line, and the line it lands on: on a phone, and from tablet width up. */
type Run = { words: number; narrow: number; wide: number }

/**
 * Where the headline breaks after the brackets, which have a line of their own
 * (line 1, under the first words on line 0). It only sets the order in which
 * the lines rise: where a window breaks them elsewhere, nothing but that order
 * differs. tests/e2e/hero-title.spec.ts checks it at 375 and 1440 pixels.
 */
const RUNS: Readonly<Record<Locale, readonly Run[]>> = {
  en: [
    { words: 2, narrow: 2, wide: 2 },
    { words: 1, narrow: 3, wide: 2 },
    { words: 2, narrow: 4, wide: 3 },
  ],
  id: [
    { words: 2, narrow: 2, wide: 2 },
    { words: 1, narrow: 3, wide: 2 },
    { words: 2, narrow: 3, wide: 3 },
    { words: 1, narrow: 4, wide: 3 },
  ],
}

export type TitleRun = { text: string; narrow: number; wide: number }
export type TitleParts = { before: string; after: readonly TitleRun[] }

/** The headline taken apart around the first of HERO_WORDS. */
export function titleParts(title: string, locale: Locale): TitleParts {
  const words = title.split(' ')
  const at = words.indexOf(HERO_WORDS[0])
  if (at < 1) throw new Error(`The headline must hold "${HERO_WORDS[0]}" after its first word: ${title}`)
  const rest = words.slice(at + 1)
  const runs = RUNS[locale]
  const starts = runs.map((_, index) => runs.slice(0, index).reduce((sum, run) => sum + run.words, 0))
  return {
    before: words.slice(0, at).join(' '),
    // The last run takes whatever is left, so no word can go missing.
    after: runs.map((run, index) => ({
      text: rest.slice(starts[index], index === runs.length - 1 ? undefined : starts[index] + run.words).join(' '),
      narrow: run.narrow,
      wide: run.wide,
    })),
  }
}
