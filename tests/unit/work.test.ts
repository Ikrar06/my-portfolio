import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { FEATURED, getSelectedWork, LISTED, WorkSelectionError } from '@/data/work'

describe('selected work', () => {
  it('features three projects, in the planned order', async () => {
    const { featured } = await getSelectedWork('en')
    expect(featured.map((p) => p.slug)).toEqual(['tabe-lontara', 'sulo', 'pokja-ai-rag-assistant'])
    expect(FEATURED).toHaveLength(3)
  })

  it('lists eight more, the strongest evidence first: work for a company, for a public agency, for a client, live systems, then data and model work', async () => {
    const { listed } = await getSelectedWork('en')
    expect(listed.map((p) => p.slug)).toEqual([...LISTED])
    expect([...LISTED]).toEqual([
      'iconnet-opex-dashboard',
      'sinora',
      'cirebon-kuring-cafe',
      'smartfarm-tonasa',
      'nyc-311-data-mining',
      'chatbot-pustu',
      'absa-financial-news',
      'self-driving-car-rl',
    ])
  })

  it('shows range beyond retrieval: fine-tuning, reinforcement learning, data mining and products', () => {
    const all = [...FEATURED, ...LISTED]
    for (const slug of ['absa-financial-news', 'self-driving-car-rl', 'nyc-311-data-mining', 'sulo']) {
      expect(all).toContain(slug)
    }
  })

  it('shows one system per employer: the page is a selection, and the rest is in the index', () => {
    expect(LISTED).toContain('iconnet-opex-dashboard')
    expect(LISTED).not.toContain('iconnet-sales-dashboard')
  })

  it('says how many projects there are in all, for the link to the index', async () => {
    const { featured, listed, total } = await getSelectedWork('en')
    expect(total).toBe(18)
    expect(total).toBeGreaterThan(featured.length + listed.length)
  })

  it('shows the hackathon win as a badge, and as a plaque with its place, its event and the field it was chosen from, with the rest in cells', async () => {
    const want = {
      en: {
        award: { badge: '1st place, Makassar Hackathon', place: '1st place', event: 'Makassar Hackathon 2026', field: 'Chosen from ten finalists' },
        values: ['Public Services', 'Makassar City Government', 'Product design and full-stack build', 'Bersatu Berserikat, a team of three'],
      },
      id: {
        award: { badge: 'Juara 1, Makassar Hackathon', place: 'Juara 1', event: 'Makassar Hackathon 2026', field: 'Terpilih dari sepuluh finalis' },
        values: ['Public Services', 'Pemerintah Kota Makassar', 'Desain produk dan pembangunan full-stack', 'Bersatu Berserikat, tim tiga orang'],
      },
    }
    for (const locale of ['en', 'id'] as const) {
      const { featured } = await getSelectedWork(locale)
      const tabe = featured.find((work) => work.slug === 'tabe-lontara')!
      expect(tabe.award).toEqual(want[locale].award)
      // Said once: as the badge, not again among the chips.
      expect(tabe.chips.join(' ')).not.toMatch(/Makassar Hackathon/)
      expect(tabe.sheet?.map((cell) => cell.id)).toEqual(['track', 'host', 'part', 'team'])
      expect(tabe.sheet?.map((cell) => cell.value)).toEqual(want[locale].values)
      expect(tabe.sheet!.find((cell) => cell.id === 'host')!.href).toBe('https://hackathon.makassarkota.go.id')
      expect(featured.filter((work) => work.award).map((work) => work.slug)).toEqual(['tabe-lontara'])
    }
  })

  it('gives the university assistant its own cells, saying whose it is and how far along', async () => {
    for (const locale of ['en', 'id'] as const) {
      const { featured } = await getSelectedWork(locale)
      const lead = featured.find((work) => work.slug === 'pokja-ai-rag-assistant')!
      const rest = featured.filter((work) => work !== lead)
      expect(lead.sheet?.map((cell) => cell.id)).toEqual(['for', 'unit', 'part', 'serving', 'target', 'status'])
      const text = JSON.stringify(lead)
      expect(text).toContain('Universitas Hasanuddin')
      expect(text).toContain('LTDKA')
      // It is official and it is not finished: both are said, and the load figure is called a target.
      expect(lead.chips.join(' ')).toMatch(locale === 'en' ? /official/i : /resmi/i)
      expect(lead.sheet!.find((cell) => cell.id === 'status')!.value).toMatch(locale === 'en' ? /in development/i : /dalam pengembangan/i)
      expect(lead.sheet!.find((cell) => cell.id === 'target')!.value).toMatch(/500/)
      // The institute can be checked: its cell leads to its own site on the university's domain.
      expect(lead.sheet!.find((cell) => cell.id === 'unit')!.href).toBe('https://ltdka.unhas.ac.id')
      // Since the move to LTDKA the whole assistant is his to build (owner, 2026-11-29): interface, backend and the AI pipeline.
      // It says the breadth of the work without claiming he works alone.
      expect(lead.sheet!.find((cell) => cell.id === 'part')!.value).toMatch(locale === 'en' ? /end to end.*interface.*backend.*AI/i : /ujung ke ujung.*antarmuka.*backend.*AI/i)
      expect(text).not.toMatch(/retrieval core|inti retrieval|solo|alone|sendirian|seorang diri/i)
      expect(lead.sheet!.find((cell) => cell.id === 'target')!.label).toMatch(locale === 'en' ? /target/i : /target/i)
      expect(text).not.toMatch(/uniai|team 2|tim 2|three-team/i)
      // Every featured card has cells of its own, so no card reads as unfinished beside the others.
      expect(rest.filter((work) => work.sheet !== undefined).map((work) => work.slug)).toEqual(['tabe-lontara', 'sulo'])
    }
  })

  it('gives Sulo six cells, each as its case study or the CV states it, with its site as a link', async () => {
    const want = {
      en: ['Students of Universitas Hasanuddin', 'Design and build, as an independent project', 'Version 1.0.0, 25 November 2026', 'Over 1,300 in three weeks', '4.7 of 5, from 18 students', 'sulo.ikrar.dev'],
      id: ['Mahasiswa Universitas Hasanuddin', 'Desain dan pembangunan, sebagai proyek mandiri', 'Versi 1.0.0, 25 November 2026', 'Lebih dari 1.300 dalam tiga minggu', '4,7 dari 5, oleh 18 mahasiswa', 'sulo.ikrar.dev'],
    }
    for (const locale of ['en', 'id'] as const) {
      const { featured } = await getSelectedWork(locale)
      const sulo = featured.find((work) => work.slug === 'sulo')!
      expect(sulo.sheet?.map((cell) => cell.id)).toEqual(['for', 'part', 'released', 'downloads', 'rating', 'site'])
      expect(sulo.sheet?.map((cell) => cell.value)).toEqual(want[locale])
      expect(sulo.sheet!.find((cell) => cell.id === 'site')!.href).toBe('https://sulo.ikrar.dev')
    }
  })

  it('never lists a project twice', () => {
    const all = [...FEATURED, ...LISTED]
    expect(new Set(all).size).toBe(all.length)
  })

  it.each(['en', 'id'] as const)('gives every project a name, a kind and one short fact in %s', async (locale) => {
    const { featured, listed } = await getSelectedWork(locale)
    for (const project of [...featured, ...listed]) {
      expect(project.name.trim(), project.slug).not.toBe('')
      expect(project.chips.length, project.slug).toBeGreaterThanOrEqual(1)
      for (const chip of project.chips) expect(chip, project.slug).toMatch(/^[^·]+$/)
      expect(project.fact.length, project.slug).toBeGreaterThan(20)
      expect(project.fact.length, project.slug).toBeLessThanOrEqual(160)
      expect(project.fact, project.slug).toMatch(/\.$/)
    }
  })

  it.each(['en', 'id'] as const)('gives the three featured projects a longer description in %s', async (locale) => {
    const { featured } = await getSelectedWork(locale)
    for (const project of featured) expect(project.blurb?.length ?? 0, project.slug).toBeGreaterThan(80)
  })

  it('translates the facts rather than repeating the English', async () => {
    const english = await getSelectedWork('en')
    const indonesian = await getSelectedWork('id')
    const facts = (work: typeof english) => [...work.featured, ...work.listed].map((p) => p.fact)
    expect(facts(indonesian).filter((fact, i) => fact === facts(english)[i])).toEqual([])
  })

  it('links each project to its case study and carries its year', async () => {
    const { featured, listed } = await getSelectedWork('en')
    for (const project of [...featured, ...listed]) {
      expect(project.href).toBe(`/project/${project.slug}`)
      expect(project.year).toBeGreaterThanOrEqual(2025)
    }
  })

  it('keeps every line free of the forbidden names', async () => {
    for (const locale of ['en', 'id'] as const) {
      const { featured, listed } = await getSelectedWork(locale)
      expect(JSON.stringify([...featured, ...listed])).not.toMatch(/uniai|team 2|tim 2/i)
    }
  })
})

describe('selected work with broken content', () => {
  const doc = (slug: string) => `---\ntitle: "T ${slug}"\nslug: "${slug}"\nsummary: "S"\nyear: 2026\n---\nBody\n`
  let root: string

  beforeAll(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'work-'))
    for (const dir of ['en/projects', 'en/design', 'en/shots']) await fs.mkdir(path.join(root, dir), { recursive: true })
    const slugs = [...FEATURED, ...LISTED]
    await Promise.all(slugs.map((slug) => fs.writeFile(path.join(root, 'en/projects', `${slug}.mdx`), doc(slug))))
  })

  afterAll(async () => {
    await fs.rm(root, { recursive: true, force: true })
  })

  it('loads when every project is present', async () => {
    const { featured, listed } = await getSelectedWork('en', root)
    expect(featured).toHaveLength(3)
    expect(listed).toHaveLength(8)
  })

  it('names the project that is missing', async () => {
    const file = path.join(root, 'en/projects/sulo.mdx')
    const saved = await fs.readFile(file, 'utf8')
    await fs.rm(file)
    await expect(getSelectedWork('en', root)).rejects.toThrow(WorkSelectionError)
    await expect(getSelectedWork('en', root)).rejects.toThrow(/sulo/)
    await fs.writeFile(file, saved)
  })

})
