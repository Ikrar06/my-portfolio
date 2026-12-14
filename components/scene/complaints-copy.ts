import type { Locale } from '@/i18n/routing'

/**
 * How much more often the buildings with the whole pattern had verified
 * violations, as the study found it (data/work.ts): the two ends of the range
 * and how the range is written in each language.
 */
export const VIOLATIONS = { low: 12, high: 44 } as const
export const RANGE: Record<Locale, (low: number, high: number) => string> = {
  en: (low, high) => `${low} to ${high}x`,
  id: (low, high) => `${low} hingga ${high}x`,
}
