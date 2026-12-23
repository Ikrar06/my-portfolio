import type { Locale } from '@/i18n/routing'

/** The words of SINORA's scene, all from its study. The button is the one its editor has on a flagged paragraph. */
export const WORDS: Record<Locale, { recording: string; transcript: string; minutes: string; confirm: string; confirmed: string }> = {
  en: { recording: 'recording', transcript: 'transcript', minutes: 'minutes', confirm: 'Confirm', confirmed: 'Confirmed' },
  id: { recording: 'rekaman', transcript: 'transkrip', minutes: 'notula', confirm: 'Konfirmasi', confirmed: 'Dikonfirmasi' },
}

/** What the drawing shows, for a screen reader. */
export const ALT: Record<Locale, string> = {
  en: 'A meeting recording runs past a listener, which splits it into one line for each of three speakers and types the transcript. Then the minutes are written paragraph by paragraph, and each is tied to its quote in the transcript. The last one has no quote, so it is flagged until a person confirms it.',
  id: 'Rekaman rapat lewat di bawah pendengar, yang memisahkannya menjadi satu jalur untuk tiap pembicara dari tiga pembicara dan mengetik transkripnya. Lalu notula ditulis paragraf demi paragraf, dan tiap paragraf diikat ke kutipannya di transkrip. Paragraf terakhir tidak punya kutipan, jadi ditandai sampai seseorang mengonfirmasinya.',
}
