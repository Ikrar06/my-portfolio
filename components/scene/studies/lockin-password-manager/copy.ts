import type { Locale } from '@/i18n/routing'

/** How the count of PBKDF2's rounds is written: as far as it has got, and with a plus once it is done. */
export type Count = (value: number, done: boolean) => string

const counting = (locale: string): Count => {
  const format = new Intl.NumberFormat(locale)
  return (value, done) => `${format.format(value)}${done ? '+' : ''}`
}

/**
 * Every word LockIn's scene shows, as the study says it (content/en and
 * content/id, projects/lockin.mdx). PBKDF2 and AES-256-GCM are names and are
 * not translated; the count is the study's "100,000+ iterations".
 */
export const COPY: Record<Locale, { browser: string; server: string; master: string; encryption: string; verification: string; logout: string; alt: string; count: Count }> = {
  en: {
    browser: 'browser',
    server: 'server',
    master: 'master password',
    encryption: 'encryption key',
    verification: 'verification key',
    logout: 'logout',
    alt: 'In the browser, PBKDF2 turns the master password into two separate keys. The encryption key seals a secret with AES-256-GCM, and only the unreadable blob and the verification key reach the server.',
    count: counting('en-US'),
  },
  id: {
    browser: 'browser',
    server: 'server',
    master: 'kata sandi utama',
    encryption: 'kunci enkripsi',
    verification: 'kunci verifikasi',
    logout: 'logout',
    alt: 'Di browser, PBKDF2 menurunkan kata sandi utama menjadi dua kunci terpisah. Kunci enkripsi mengunci rahasia dengan AES-256-GCM, dan hanya data terenkripsi yang tidak terbaca serta kunci verifikasi yang sampai ke server.',
    count: counting('id-ID'),
  },
}

/** Names, the same in every language. */
export const PBKDF2 = 'PBKDF2'
export const AES = 'AES-256-GCM'
/** The number of rounds the study gives for PBKDF2, counted up to. */
export const ROUNDS = 100_000
