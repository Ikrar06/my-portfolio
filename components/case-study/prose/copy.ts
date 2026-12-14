import type { Locale } from '@/i18n/routing'

/**
 * The few words the long text of a study gains when its flows and tables are
 * drawn: what a reader of the screen hears where a flow forks, and how a table
 * too wide for the screen is named and pointed out. In the language of the text
 * they sit in.
 */
type ProseCopy = {
  /** Read before a step that a flow reaches by a branch, with the step it leaves from. */
  readonly branchFrom: (from: string) => string
  /** The name of a table that scrolls sideways, for a keyboard and a screen reader. */
  readonly tableLabel: string
  /** The visible hint under such a table. */
  readonly tableHint: string
}

const COPY: Record<Locale, ProseCopy> = {
  en: {
    branchFrom: (from) => `Branches off from ${from}:`,
    tableLabel: 'Table, scrolls sideways',
    tableHint: 'Scroll sideways',
  },
  id: {
    branchFrom: (from) => `Bercabang dari ${from}:`,
    tableLabel: 'Tabel, bisa digeser ke samping',
    tableHint: 'Geser ke samping',
  },
}

export const proseCopy = (locale: Locale): ProseCopy => COPY[locale] ?? COPY.en
