import type { Locale } from '@/i18n/routing'

/**
 * The words of the finance dashboard's scene, all from its study. The file
 * types, the module's name and the two states of an upload batch are written
 * as the app writes them, so they are not translated.
 */
export const FILES = '.xlsx / .csv'
export const MODULE = 'OPEX'
export const STATUS = { pending: 'pending', confirmed: 'confirmed' } as const

/** The chart's legend: "Operational budget vs. realization" / "Anggaran operasional dibanding realisasi". */
export const LEGEND: Record<Locale, { budget: string; realised: string }> = {
  en: { budget: 'budget', realised: 'realization' },
  id: { budget: 'anggaran', realised: 'realisasi' },
}

/** What the drawing shows, for a screen reader. */
export const ALT: Record<Locale, string> = {
  en: 'An uploaded spreadsheet is read into a pending batch, reviewed and confirmed, and only then do its rows reach the OPEX chart, each in its own budget line.',
  id: 'Spreadsheet yang diunggah dibaca ke batch berstatus pending, ditinjau dan dikonfirmasi, dan baru setelah itu barisnya masuk ke grafik OPEX, masing-masing ke pos anggarannya.',
}
