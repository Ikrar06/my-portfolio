import type { Locale } from '@/i18n/routing'

/**
 * The words of the trust scene, all from the study: the targeted product and
 * its quality score, the three phases of the attack, the measure that moved
 * and how far it moved (content/<locale>/projects/ecommerce-trust-simulation.mdx).
 */
export const PRODUCT_NAME = 'BudgetBeats'
/** BudgetBeats went from 0% to 54.17% conversion under the campaign; the study rounds it to 54%. */
export const CONVERSION = 54

type Copy = { quality: string; phases: { baseline: string; burst: string; maintenance: string }; conversion: string; alt: string }

export const COPY: Record<Locale, Copy> = {
  en: {
    quality: 'quality 4.25/10',
    phases: { baseline: 'baseline', burst: 'burst', maintenance: 'maintenance' },
    conversion: 'conversion',
    alt: 'A shopper reads the honest reviews of BudgetBeats, a low-quality product, and does not buy. A burst of fake five-star reviews then fills the top of the list, the next shopper buys, and conversion goes from 0% to 54%.',
  },
  id: {
    quality: 'kualitas 4,25/10',
    phases: { baseline: 'kondisi dasar', burst: 'serbuan', maintenance: 'pemeliharaan' },
    conversion: 'konversi',
    alt: 'Seorang pembeli membaca ulasan asli BudgetBeats, produk berkualitas rendah, dan tidak membeli. Lalu serbuan ulasan palsu bintang lima memenuhi bagian atas daftar, pembeli berikutnya membeli, dan konversi naik dari 0% menjadi 54%.',
  },
}
