import type { Locale } from '@/i18n/routing'

/**
 * Every word of the restaurant API's scene, as the study writes it
 * (restaurant-api.mdx, in English and Indonesian). The states, the table's statuses
 * and the order number's format are names in the code, so they are not
 * translated.
 */
/** The order workflow, from "Order Workflow": the way an order goes when it is not cancelled. */
export const STATES = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'] as const

/** What a DINE_IN order does to its table, from "Table status". */
export const TABLE_STATES = { free: 'AVAILABLE', busy: 'OCCUPIED' } as const

/** The order number the API generates, as its format is written in the study. */
export const TICKET = 'ORD-YYYYMMDD-XXXX'

/** "Skipping states is rejected" / "melompati status ditolak". */
export const STAMP_COPY: Record<Locale, string> = { en: 'rejected', id: 'ditolak' }

/** What a COMPLETED order unlocks, from the order workflow's side effects. */
export const REVIEWS_COPY: Record<Locale, string> = { en: 'reviews', id: 'ulasan' }

/** What a screen reader is told the drawing shows. */
export const ALT: Record<Locale, string> = {
  en: 'An order moves through its states one at a time, from PENDING to COMPLETED. An attempt to skip a state is rejected, its table stays OCCUPIED until the order is completed, and completing it unlocks reviews.',
  id: 'Sebuah pesanan melewati statusnya satu per satu, dari PENDING sampai COMPLETED. Percobaan melompati status ditolak, mejanya tetap OCCUPIED sampai pesanan selesai, dan pesanan yang selesai membuka ulasan.',
}
