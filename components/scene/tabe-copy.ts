import type { Locale } from '@/i18n/routing'

/**
 * The words of Tabe Lontara's scene. The steps are the agent's own, as the
 * project's README lists them: it picks one of Lontara+'s 47 categories,
 * fills in the ward, merges the same complaint from nearby and suggests how
 * urgent it is. The two screens are the README's own screenshots, made with
 * sample data on 20 December 2026.
 */
export const COPY: Record<Locale, { citizen: string; officer: string; draft: string; steps: readonly string[]; shots: readonly [string, string] }> = {
  en: {
    citizen: 'Citizen',
    officer: 'Officer',
    draft: 'Lontara+ draft',
    steps: ['Category', 'Ward', 'Merge', 'Urgency'],
    shots: ['Tabe Lontara on a phone: a citizen reports by voice while the complaint card fills in', "The complaint sent, with its tracking number and the steps Tabe' has already done"],
  },
  id: {
    citizen: 'Warga',
    officer: 'Petugas',
    draft: 'Draf Lontara+',
    steps: ['Kategori', 'Kelurahan', 'Gabung', 'Urgensi'],
    shots: ['Tabe Lontara di HP: warga melapor lewat suara sementara kartu aduan terisi', "Aduan terkirim, dengan nomor lacak dan langkah yang sudah dikerjakan Tabe'"],
  },
}

/** The tracking number on the screenshot the scene ends on. A number, so it is not translated. */
export const CODE = 'TL-7661'

/** The two screens the scene ends on, the one behind first. */
export const SHOTS = [
  { src: '/images/tabe-lontara/warga-bicara.webp', width: 780, height: 1688 },
  { src: '/images/tabe-lontara/warga-terkirim.webp', width: 780, height: 1688 },
] as const
