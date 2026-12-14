import type { Locale } from '@/i18n/routing'

/**
 * The words of the ICONNET sales scene, all from the study itself: the two
 * formats the exports come in, the key they are joined on, what they become,
 * and where the map is of. The formats and the island are names, so they are
 * not translated.
 */
export const FORMATS = { utf: 'UTF-16', csv: 'CSV' } as const
export const ISLAND_NAME = 'Sulawesi'

export const COPY: Record<Locale, { key: string; view: string; alt: string }> = {
  en: {
    key: 'application ID',
    view: 'one customer view',
    alt: 'Six iCRM exports are joined on the application ID into one customer view, which is shown on a map of Sulawesi.',
  },
  id: {
    key: 'ID aplikasi',
    view: 'satu tampilan pelanggan',
    alt: 'Enam ekspor iCRM digabungkan berdasarkan ID aplikasi menjadi satu tampilan pelanggan, yang ditampilkan di peta Sulawesi.',
  },
}
