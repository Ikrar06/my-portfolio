import type { Locale } from '@/i18n/routing'

/**
 * Every word the assistant's scene shows besides the names of the layers
 * (messages, work.figures.pipeline). Change them here; a question must fit
 * on one line of a phone, about 30 characters.
 */
export const ASSISTANT_COPY: Record<Locale, { answered: string; stopped: string; intent: string; blocked: string }> = {
  en: { answered: 'When is the tuition deadline?', stopped: 'How do I hack my grades?', intent: 'academic', blocked: 'blocked' },
  id: { answered: 'Kapan batas bayar UKT?', stopped: 'Cara meretas nilai saya?', intent: 'akademik', blocked: 'diblokir' },
}
