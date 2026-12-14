import type { Locale } from '@/i18n/routing'

/**
 * The words of Smartfarm Tonasa's scene, each taken from the study itself
 * (content/{en,id}/projects/smartfarm-tonasa.mdx). "TDS" and "Web Push" are
 * names of things in its tools and are not translated.
 */
export const COPY: Record<Locale, { band: string; refill: string; alt: string }> = {
  en: {
    // "The healthy range is learned from this installation's own data"
    band: 'healthy range',
    // "When the solution will need refilling"
    refill: 'refill',
    alt: 'A TDS sensor in the melon tank sends its readings to a worker, which learns the healthy range, forecasts when the solution will need refilling and pushes that recommendation to the manager, who makes the final call.',
  },
  id: {
    band: 'rentang sehat',
    refill: 'isi ulang',
    alt: 'Sensor TDS di tangki melon mengirim bacaannya ke worker, yang mempelajari rentang sehat, memperkirakan kapan larutan perlu diisi ulang, dan mengirim rekomendasi itu ke pengelola, yang memegang keputusan akhir.',
  },
}

export const NAMES = { probe: 'TDS', push: 'Web Push' } as const
