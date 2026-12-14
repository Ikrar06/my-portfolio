/** Facts about the person the site is about. One place, so nothing is written twice. */

import type { Locale } from '@/i18n/routing'

export const NAME = 'Ikrar Gempur Tirani'

/** What he does. The same words in both languages. */
export const ROLE = 'AI Engineer'

export const CONTACT = {
  email: 'ikrargempurtrn@gmail.com',
  github: 'https://github.com/Ikrar06',
  linkedin: 'https://www.linkedin.com/in/ikrargempurtirani/',
  instagram: 'https://www.instagram.com/krargmprr/',
} as const

/** His profiles on other sites, in the order every list of them uses. Names are brand names and are not translated. */
export const PROFILES = [
  { name: 'GitHub', href: CONTACT.github },
  { name: 'LinkedIn', href: CONTACT.linkedin },
  { name: 'Instagram', href: CONTACT.instagram },
] as const

export const CV_PATH = '/cv/Ikrar-Gempur-Tirani-CV.pdf'


export type FactId = 'role' | 'currently' | 'education' | 'basedIn' | 'openTo'
export type Fact = { id: FactId; label: string; value: string }

/**
 * The title-block facts, per language. Values confirmed by the owner on
 * 2026-11-28 (design doc, section 6): GPA 3.93, employer named as Pokja AI,
 * LTDKA, with no product name and no team structure.
 */
const FACTS: Record<Locale, readonly Fact[]> = {
  en: [
    { id: 'role', label: 'Role', value: ROLE },
    { id: 'currently', label: 'Currently', value: 'AI Engineer (Part-time), Pokja AI, LTDKA Universitas Hasanuddin' },
    { id: 'education', label: 'Education', value: 'Informatics Engineering, Hasanuddin University. GPA 3.93' },
    { id: 'basedIn', label: 'Based in', value: 'Makassar, Indonesia' },
    { id: 'openTo', label: 'Open to', value: 'Full-time AI/ML roles, internships, freelance, research' },
  ],
  id: [
    { id: 'role', label: 'Peran', value: ROLE },
    { id: 'currently', label: 'Saat ini', value: 'AI Engineer (Paruh Waktu), Pokja AI, LTDKA Universitas Hasanuddin' },
    { id: 'education', label: 'Pendidikan', value: 'Teknik Informatika, Universitas Hasanuddin. IPK 3,93' },
    { id: 'basedIn', label: 'Domisili', value: 'Makassar, Indonesia' },
    { id: 'openTo', label: 'Terbuka untuk', value: 'Kerja penuh waktu AI/ML, magang, freelance, riset' },
  ],
}

export function getFacts(locale: Locale): readonly Fact[] {
  return FACTS[locale]
}
