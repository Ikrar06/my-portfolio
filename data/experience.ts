/**
 * Where he has worked and led. Roles, organisations and dates follow the CV
 * and the facts the owner confirmed on 2026-11-28 (design doc, section 6).
 */

import type { Locale } from '@/i18n/routing'

type Localized = Record<Locale, string>

export type Role = {
  id: string
  title: string
  organisation: string
  /** The organisation's own site, where the role can be checked. */
  organisationUrl?: string
  /** A short qualification of the organisation, shown beside it. */
  note?: string
  /** Year and month, as YYYY-MM. */
  start: string
  /** Year and month, or null while the role is current. */
  end: string | null
  summary: string
  links: ReadonlyArray<{ label: string; href: string }>
}

type RoleSource = {
  id: string
  title: Localized
  organisation: string
  organisationUrl?: string
  note?: Localized
  start: string
  end: string | null
  summary: Localized
  links?: ReadonlyArray<{ label: Localized; href: string }>
}

const ENGINEERING: readonly RoleSource[] = [
  {
    id: 'pokja-ai',
    title: { en: 'AI Engineer (Part-time)', id: 'AI Engineer (Paruh Waktu)' },
    organisation: 'Pokja AI, LTDKA Universitas Hasanuddin',
    organisationUrl: 'https://ltdka.unhas.ac.id',
    note: {
      en: 'Institute for Digital Transformation and Artificial Intelligence; DSITD until July 2026',
      id: 'Lembaga Transformasi Digital dan Kecerdasan Artifisial; DSITD sampai Juli 2026',
    },
    start: '2026-02',
    end: null,
    summary: {
      en: "I build the university's academic assistant end to end, from the interface and backend to the AI pipeline: OCR ingestion, embeddings and reranking, a vector database with semantic caching, six layers of safety and routing, and a vision-language model served with vLLM on one GPU.",
      id: 'Saya membangun asisten akademik kampus dari ujung ke ujung, dari antarmuka dan backend sampai pipeline AI: ingesti OCR, embedding dan reranking, vector database dengan semantic caching, enam lapis keamanan dan routing, serta model vision-language yang disajikan dengan vLLM di satu GPU.',
    },
    links: [{ label: { en: 'Academic assistant', id: 'Asisten akademik' }, href: '/project/pokja-ai-rag-assistant' }],
  },
  {
    id: 'icon-plus',
    title: { en: 'Full Stack Developer Intern', id: 'Full Stack Developer Intern' },
    organisation: 'PLN Icon Plus (ICONNET), SBU Sulawesi & IBT',
    // The company has many units; this is the account of the one he worked in.
    organisationUrl: 'https://www.instagram.com/iconnet.sulawesi/',
    start: '2026-02',
    end: '2026-04',
    summary: {
      en: 'In a team of four interns I built two internal systems: a finance dashboard that replaced spreadsheet reporting, and a sales dashboard fed by a Python pipeline that joins six iCRM exports. Both run on a Linux server, and every penetration-test finding on the finance dashboard was fixed before rollout.',
      id: 'Dalam tim berempat saya membangun dua sistem internal: dashboard keuangan yang menggantikan pelaporan spreadsheet, dan dashboard penjualan yang diisi pipeline Python penggabung enam ekspor iCRM. Keduanya berjalan di server Linux, dan semua temuan uji penetrasi pada dashboard keuangan diperbaiki sebelum rilis.',
    },
    links: [
      { label: { en: 'Finance dashboard', id: 'Dashboard keuangan' }, href: '/project/iconnet-opex-dashboard' },
      { label: { en: 'Sales dashboard', id: 'Dashboard penjualan' }, href: '/project/iconnet-sales-dashboard' },
    ],
  },
  {
    id: 'cirebon-kuring',
    title: { en: 'Full Stack Developer, freelance', id: 'Full Stack Developer, freelance' },
    organisation: 'Cirebon Kuring Cafe',
    organisationUrl: 'https://www.instagram.com/cirebonkuring_caferesto/',
    start: '2025-06',
    end: '2026-01',
    summary: {
      en: "I designed and built the cafe's operating system on my own: QR table ordering, a tablet app for four staff roles, an employee portal and an owner dashboard, all on one Supabase backend.",
      id: 'Saya merancang dan membangun sendiri sistem operasional kafe: pemesanan meja lewat QR, aplikasi tablet untuk empat peran staf, portal karyawan, dan dashboard pemilik, semuanya di satu backend Supabase.',
    },
    links: [{ label: { en: 'Cafe system', id: 'Sistem kafe' }, href: '/project/cirebon-kuring-cafe' }],
  },
]

const LEADERSHIP: readonly RoleSource[] = [
  {
    id: 'gdgoc',
    title: { en: 'Head of Creative Media', id: 'Kepala Divisi Creative Media' },
    organisation: 'Google Developer Group on Campus, Hasanuddin University',
    start: '2025-08',
    end: '2026-08',
    summary: {
      en: 'I led a team of six for one term. The Instagram community grew 46%, from 2,800 to 4,100 followers, and passed one million total views, with a record 515,000 in a single month.',
      id: 'Saya memimpin tim beranggotakan enam orang selama satu periode. Komunitas Instagram tumbuh 46%, dari 2.800 menjadi 4.100 pengikut, dan menembus satu juta total tayangan, dengan rekor 515.000 dalam satu bulan.',
    },
  },
  {
    id: 'recursion',
    title: {
      en: 'Publication, Design and Documentation Coordinator',
      id: 'Koordinator Publikasi, Desain, dan Dokumentasi',
    },
    organisation: 'Recursion UH',
    start: '2024-09',
    end: '2025-04',
    summary: {
      en: "I coordinated publication for the university's first national informatics competition and built its social presence from nothing to 894 followers with 96 posts in eight months.",
      id: 'Saya mengoordinasikan publikasi kompetisi informatika tingkat nasional pertama di kampus dan membangun kehadiran sosialnya dari nol menjadi 894 pengikut dengan 96 unggahan dalam delapan bulan.',
    },
  },
]

function localise(role: RoleSource, locale: Locale): Role {
  return {
    id: role.id,
    title: role.title[locale],
    organisation: role.organisation,
    ...(role.organisationUrl ? { organisationUrl: role.organisationUrl } : {}),
    note: role.note?.[locale],
    start: role.start,
    end: role.end,
    summary: role.summary[locale],
    links: (role.links ?? []).map((link) => ({ label: link.label[locale], href: link.href })),
  }
}

export function getExperience(locale: Locale): { engineering: readonly Role[]; leadership: readonly Role[] } {
  return {
    engineering: ENGINEERING.map((role) => localise(role, locale)),
    leadership: LEADERSHIP.map((role) => localise(role, locale)),
  }
}

const YEAR_MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/
const LOCALE_TAG: Record<Locale, string> = { en: 'en-US', id: 'id-ID' }

export function formatMonth(value: string, locale: Locale): string {
  const match = YEAR_MONTH.exec(value)
  if (!match) throw new RangeError(`Expected a date as YYYY-MM, received "${value}"`)
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1))
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)
}

/** A role's period for display, for example "Feb 2026 – Present". */
export function formatPeriod(role: Pick<Role, 'start' | 'end'>, locale: Locale, present: string): string {
  const end = role.end === null ? present : formatMonth(role.end, locale)
  return `${formatMonth(role.start, locale)} – ${end}`
}
