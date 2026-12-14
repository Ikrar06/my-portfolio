import type { Locale } from '@/i18n/routing'

/**
 * Every word the scene shows, all of them from the study
 * (content/*\/projects/financial-sentiment-analysis.mdx). The headline is the
 * study's own example and stays in English in both languages, as the dataset
 * is; it is set on two lines, one entity at the start of each.
 */
export const HEADLINE = { lines: ['Gold shines on seasonal demand;', 'Silver dull'] } as const
/** The two entities of the headline, in the order they are read. */
export const ENTITIES = ['Gold', 'Silver'] as const
/** The model and the input format of the study, which are names and not translated. */
export const MODEL_NAME = 'RoBERTa-base'
export const TOKENS = { cls: '[CLS]', sep: '[SEP]' } as const

/** The three classes of the head, in the study's order, and what a screen reader is told. */
export const ABSA_COPY: Record<Locale, { classes: readonly [string, string, string]; alt: string }> = {
  en: {
    classes: ['negative', 'neutral', 'positive'],
    alt: '"Gold shines on seasonal demand; Silver dull" yields Gold: positive, Silver: negative.',
  },
  id: {
    classes: ['negatif', 'netral', 'positif'],
    alt: '"Gold shines on seasonal demand; Silver dull" menghasilkan Gold: positif, Silver: negatif.',
  },
}
