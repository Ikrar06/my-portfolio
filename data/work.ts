/**
 * The work shown on the landing page: which projects, in what order, and the
 * one line each is introduced with. The lines live here, in both languages,
 * so the landing page reads fully in the visitor's language even while a case
 * study itself is still untranslated.
 */
import { getCodingProjects } from '@/lib/projects'
import type { Locale } from '@/i18n/routing'

type Localized = Record<Locale, string>

type Selection = {
  slug: string
  name: Localized
  /** What kind of work it is, and for whom or at what scale: a word or two to a chip. */
  chips: Record<Locale, readonly string[]>
  /** One sentence that carries the project's strongest fact. */
  fact: Localized
  /** A longer description, for the three featured projects. */
  blurb?: Localized
  /**
   * A prize the work won: a badge of its own before the chips, and a plaque
   * on the card with the place, the event and the field it won from.
   */
  award?: { badge: Localized; place: Localized; event: Localized; field: Localized }
  /** Facts set in a grid: what the work is and how it went, or what the win was. */
  sheet?: ReadonlyArray<{ id: string; label: Localized; value: Localized; href?: string }>
}

export type Award = {
  /** The words of the badge before the chips. */
  badge: string
  place: string
  event: string
  /** The field it was chosen from, as a sentence. */
  field: string
}

export type WorkEntry = {
  slug: string
  href: string
  year: number
  name: string
  chips: readonly string[]
  fact: string
  blurb?: string
  award?: Award
  /** A cell with an address is a link to where the fact can be checked. */
  sheet?: ReadonlyArray<{ id: string; label: string; value: string; href?: string }>
}

/** A project named here has no case study in the content directory. */
export class WorkSelectionError extends Error {
  constructor(slug: string) {
    super(`The landing page selects "${slug}", but content/en/projects has no case study with that slug.`)
    this.name = 'WorkSelectionError'
  }
}

const FEATURED_WORK: readonly Selection[] = [
  {
    slug: 'tabe-lontara',
    name: { en: 'Tabe Lontara', id: 'Tabe Lontara' },
    chips: { en: ['AI agent'], id: ['Agen AI'] },
    // Each fact as the case study states it. The badge leaves out the year, which stands beside it on the card.
    award: {
      badge: { en: '1st place, Makassar Hackathon', id: 'Juara 1, Makassar Hackathon' },
      place: { en: '1st place', id: 'Juara 1' },
      event: { en: 'Makassar Hackathon 2026', id: 'Makassar Hackathon 2026' },
      field: { en: 'Chosen from ten finalists', id: 'Terpilih dari sepuluh finalis' },
    },
    // The rest of the win, cell by cell. The host's cell leads to the event's own site.
    sheet: [
      { id: 'track', label: { en: 'Track', id: 'Track' }, value: { en: 'Public Services', id: 'Public Services' } },
      {
        id: 'host',
        label: { en: 'Held by', id: 'Penyelenggara' },
        value: { en: 'Makassar City Government', id: 'Pemerintah Kota Makassar' },
        href: 'https://hackathon.makassarkota.go.id',
      },
      { id: 'part', label: { en: 'My part', id: 'Peran saya' }, value: { en: 'Product design and full-stack build', id: 'Desain produk dan pembangunan full-stack' } },
      { id: 'team', label: { en: 'Team', id: 'Tim' }, value: { en: 'Bersatu Berserikat, a team of three', id: 'Bersatu Berserikat, tim tiga orang' } },
    ],
    blurb: {
      en: "Makassar residents report a city problem by talking to their phone, with no app to install and no login. An AI agent tidies the complaint, an officer checks it, and it is forwarded to Lontara+, the city's own app.",
      id: 'Warga Makassar cukup bercerita ke HP untuk melaporkan masalah kota, tanpa unduh aplikasi dan tanpa login. Agen AI merapikan aduannya, petugas memeriksa, lalu aduan diteruskan ke Lontara+, aplikasi resmi kota.',
    },
    fact: {
      en: 'Every step the agent takes leaves a trace the officer can read before anything goes out.',
      id: 'Setiap langkah agen meninggalkan jejak yang bisa dibaca petugas sebelum aduan diteruskan.',
    },
  },
  {
    slug: 'sulo',
    name: { en: 'Sulo', id: 'Sulo' },
    chips: { en: ['Product', 'extension, Android, iPhone'], id: ['Produk', 'ekstensi, Android, iPhone'] },
    blurb: {
      en: 'A study companion for Hasanuddin University students. It puts tasks, deadlines and attendance from the campus learning system next to the academic calendar, and reminds you before things are due.',
      id: 'Teman belajar untuk mahasiswa Universitas Hasanuddin. Tugas, tenggat, dan presensi dari sistem pembelajaran kampus tampil di samping kalender akademik, lengkap dengan pengingat sebelum jatuh tempo.',
    },
    fact: {
      en: 'One shared core runs all three apps, and student data never leaves the device.',
      id: 'Satu inti bersama menjalankan ketiga aplikasi, dan data mahasiswa tidak pernah meninggalkan perangkat.',
    },
    // Each cell as the case study states it (client, team, role, the 1.0.0 release, the respondents' scores)
    // or as the CV does (downloads in the first three weeks). The site's cell leads to Sulo itself.
    sheet: [
      { id: 'for', label: { en: 'For', id: 'Untuk' }, value: { en: 'Students of Universitas Hasanuddin', id: 'Mahasiswa Universitas Hasanuddin' } },
      { id: 'part', label: { en: 'My part', id: 'Peran saya' }, value: { en: 'Design and build, as an independent project', id: 'Desain dan pembangunan, sebagai proyek mandiri' } },
      { id: 'released', label: { en: 'Released', id: 'Rilis' }, value: { en: 'Version 1.0.0, 25 November 2026', id: 'Versi 1.0.0, 25 November 2026' } },
      { id: 'downloads', label: { en: 'Downloads', id: 'Unduhan' }, value: { en: 'Over 1,300 in three weeks', id: 'Lebih dari 1.300 dalam tiga minggu' } },
      { id: 'rating', label: { en: 'Helpfulness', id: 'Kebermanfaatan' }, value: { en: '4.7 of 5, from 18 students', id: '4,7 dari 5, oleh 18 mahasiswa' } },
      { id: 'site', label: { en: 'Site', id: 'Situs' }, value: { en: 'sulo.ikrar.dev', id: 'sulo.ikrar.dev' }, href: 'https://sulo.ikrar.dev' },
    ],
  },
  {
    slug: 'pokja-ai-rag-assistant',
    name: { en: "Hasanuddin University's academic assistant", id: 'Asisten akademik Universitas Hasanuddin' },
    chips: { en: ['Official university system', 'LLM and retrieval'], id: ['Sistem resmi universitas', 'LLM dan retrieval'] },
    // The page leads with this one: it is the university's own system. Every cell is stated in the case study,
    // and the load figure is named as a target because it is not yet a result.
    sheet: [
      { id: 'for', label: { en: 'For', id: 'Untuk' }, value: { en: 'Universitas Hasanuddin, its students and staff', id: 'Universitas Hasanuddin, mahasiswa dan stafnya' } },
      { id: 'unit', label: { en: 'Built at', id: 'Dibangun di' }, value: { en: 'Pokja AI, LTDKA', id: 'Pokja AI, LTDKA' }, href: 'https://ltdka.unhas.ac.id' },
      { id: 'part', label: { en: 'My part', id: 'Bagian saya' }, value: { en: 'End to end: interface, backend and the AI pipeline', id: 'Dari ujung ke ujung: antarmuka, backend, dan pipeline AI' } },
      { id: 'serving', label: { en: 'Serving', id: 'Penyajian' }, value: { en: 'Qwen3-VL-8B with vLLM on one NVIDIA L40S', id: 'Qwen3-VL-8B dengan vLLM di satu NVIDIA L40S' } },
      { id: 'target', label: { en: 'Load target', id: 'Target beban' }, value: { en: '500 concurrent users', id: '500 pengguna serentak' } },
      { id: 'status', label: { en: 'Status', id: 'Status' }, value: { en: 'In development', id: 'Dalam pengembangan' } },
    ],
    blurb: {
      en: "I build it end to end, from the interface and backend to the AI pipeline: document ingestion with three tiers of OCR, dense retrieval with reranking, and a vision-language model served on a single GPU.",
      id: 'Saya membangunnya dari ujung ke ujung, dari antarmuka dan backend sampai pipeline AI: ingesti dokumen dengan tiga tingkat OCR, dense retrieval dengan reranking, dan model vision-language yang disajikan di satu GPU.',
    },
    fact: {
      en: 'A six-layer safety and routing pipeline sits in front of every answer.',
      id: 'Pipeline keamanan dan routing enam lapis berdiri di depan setiap jawaban.',
    },
  },
]

/**
 * Eight more, the strongest evidence first: work for a company, for a public
 * agency and for a client, two live systems, then data and model work. The
 * page is a selection: one system per employer, and nothing whose claims the
 * code does not yet carry. Every other study is in the index.
 */
const LISTED_WORK: readonly Selection[] = [
  {
    slug: 'iconnet-opex-dashboard',
    name: { en: 'ICONNET finance dashboard', id: 'Dashboard keuangan ICONNET' },
    chips: { en: ['Full stack', 'PLN Icon Plus'], id: ['Full stack', 'PLN Icon Plus'] },
    fact: {
      en: 'Four finance workflows moved out of spreadsheets, and every penetration-test finding fixed before rollout.',
      id: 'Empat alur kerja keuangan pindah dari spreadsheet, dan semua temuan uji penetrasi diperbaiki sebelum rilis.',
    },
  },
  {
    slug: 'sinora',
    name: { en: 'SINORA meeting minutes', id: 'Notula rapat SINORA' },
    chips: { en: ['Speech AI', 'Brida Makassar'], id: ['AI suara', 'Brida Makassar'] },
    fact: {
      en: 'Each paragraph points to its quote in the recording, and one without evidence waits for a person to confirm it.',
      id: 'Tiap paragraf menunjuk ke kutipannya di rekaman, dan yang tanpa bukti menunggu konfirmasi orang.',
    },
  },
  {
    slug: 'cirebon-kuring-cafe',
    name: { en: 'Cirebon Kuring Cafe', id: 'Cirebon Kuring Cafe' },
    chips: { en: ['Full stack', 'client work'], id: ['Full stack', 'proyek klien'] },
    fact: {
      en: 'Four apps on one backend: QR ordering, staff tablet, employee portal and owner dashboard.',
      id: 'Empat aplikasi di satu backend: pemesanan QR, tablet staf, portal karyawan, dan dashboard pemilik.',
    },
  },
  {
    slug: 'smartfarm-tonasa',
    name: { en: 'Smartfarm Tonasa', id: 'Smartfarm Tonasa' },
    chips: { en: ['IoT and ML', 'greenhouse'], id: ['IoT dan ML', 'greenhouse'] },
    fact: {
      en: 'Sensor readings become recommendations that state their reasons.',
      id: 'Bacaan sensor diubah menjadi rekomendasi yang menyertakan alasannya.',
    },
  },
  {
    slug: 'nyc-311-data-mining',
    name: { en: 'NYC 311 pattern mining', id: 'Penambangan pola NYC 311' },
    chips: { en: ['Data mining', '21.3M records'], id: ['Data mining', '21,3 juta data'] },
    fact: {
      en: 'Buildings with the full six-complaint pattern had 12 to 44 times more verified violations.',
      id: 'Gedung dengan pola enam keluhan lengkap punya 12 hingga 44 kali lebih banyak pelanggaran terverifikasi.',
    },
  },
  {
    slug: 'chatbot-pustu',
    name: { en: 'Medical anamnesis chatbot', id: 'Chatbot anamnesis medis' },
    chips: { en: ['NLP', 'healthcare'], id: ['NLP', 'kesehatan'] },
    fact: {
      en: '92.61% intent accuracy across 14 classes of Indonesian patient language.',
      id: 'Akurasi intent 92,61% pada 14 kelas bahasa pasien Indonesia.',
    },
  },
  {
    slug: 'absa-financial-news',
    name: { en: 'Financial news sentiment', id: 'Sentimen berita keuangan' },
    chips: { en: ['NLP', 'fine-tuning'], id: ['NLP', 'fine-tuning'] },
    fact: {
      en: 'RoBERTa fine-tuned on 10,686 headlines: 90.6% accuracy and 0.907 F1-macro on validation pairs split by headline.',
      id: 'RoBERTa di-fine-tune pada 10.686 judul berita: akurasi 90,6% dan F1-macro 0,907 pada pasangan validasi yang dibagi per judul.',
    },
  },
  {
    slug: 'self-driving-car-rl',
    name: { en: 'Self-driving car, DQN and PPO', id: 'Mobil otonom, DQN dan PPO' },
    chips: { en: ['Reinforcement learning'], id: ['Reinforcement learning'] },
    fact: {
      en: 'Two agents learn side by side from seven distance sensors, on tracks you draw yourself.',
      id: 'Dua agen belajar berdampingan dari tujuh sensor jarak, di lintasan yang bisa digambar sendiri.',
    },
  },
]

export const FEATURED: readonly string[] = FEATURED_WORK.map((work) => work.slug)
export const LISTED: readonly string[] = LISTED_WORK.map((work) => work.slug)

/**
 * The landing page's work, in the visitor's language. Throws when a selected
 * project has no case study, so a typo fails the build instead of a link.
 */
export async function getSelectedWork(
  locale: Locale,
  root?: string,
): Promise<{ featured: WorkEntry[]; listed: WorkEntry[]; total: number }> {
  const projects = await getCodingProjects(locale, {}, root)
  const yearOf = new Map(projects.map((project) => [project.slug, project.year]))

  const toEntry = (work: Selection): WorkEntry => {
    const year = yearOf.get(work.slug)
    if (year === undefined) throw new WorkSelectionError(work.slug)
    return {
      slug: work.slug,
      href: `/project/${work.slug}`,
      year,
      name: work.name[locale],
      chips: work.chips[locale],
      fact: work.fact[locale],
      blurb: work.blurb?.[locale],
      ...(work.award
        ? { award: { badge: work.award.badge[locale], place: work.award.place[locale], event: work.award.event[locale], field: work.award.field[locale] } }
        : {}),
      ...(work.sheet ? { sheet: work.sheet.map((cell) => ({ id: cell.id, label: cell.label[locale], value: cell.value[locale], ...(cell.href ? { href: cell.href } : {}) })) } : {}),
    }
  }

  // The page is a selection; the total is what the link to the index promises.
  return { featured: FEATURED_WORK.map(toEntry), listed: LISTED_WORK.map(toEntry), total: projects.length }
}

/** The short name a project goes by on the landing page, if it is one of those shown there. */
export const shortNameOf = (slug: string, locale: Locale): string | undefined => [...FEATURED_WORK, ...LISTED_WORK].find((work) => work.slug === slug)?.name[locale]

/** What a project won, in the words of the badge on its card, for the head of its study. */
export const awardBadgeOf = (slug: string, locale: Locale): string | undefined => FEATURED_WORK.find((work) => work.slug === slug)?.award?.badge[locale]
