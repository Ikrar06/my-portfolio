import type { Locale } from '@/i18n/routing'

/**
 * The patient's message the study quotes (Dialog Management), cut where its
 * four facts begin and end. It is quoted as the patient wrote it, so it is
 * Indonesian in both languages.
 */
export const WORDS = ['sakit kepala', 'parah', 'sudah 3 hari', 'di bagian kanan'] as const

/**
 * The fields that message fills, in the order the interview asks for them,
 * named as the study names them in each language; the heading of the record,
 * and what a screen reader is told the scene shows.
 */
export const COPY: Record<Locale, { fields: readonly string[]; record: string; label: string }> = {
  en: {
    fields: ['symptom', 'duration', 'location', 'severity'],
    record: 'anamnesis',
    label: 'One patient message, "sakit kepala parah sudah 3 hari di bagian kanan", fills symptom, duration, location and severity at once, and the interview moves on past all four.',
  },
  id: {
    fields: ['gejala', 'durasi', 'lokasi', 'tingkat keparahan'],
    record: 'anamnesis',
    label: 'Satu pesan pasien, "sakit kepala parah sudah 3 hari di bagian kanan", mengisi gejala, durasi, lokasi, dan tingkat keparahan sekaligus, lalu wawancara melompati keempatnya.',
  },
}
