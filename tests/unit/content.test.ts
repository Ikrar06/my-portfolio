import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ContentFrontmatterError, ContentSlugMismatchError } from '@/lib/content/paths'
import {
  getAllProjects,
  getCodingProjects,
  getDesignProjects,
  getProjectBySlug,
  getProjectSlugs,
} from '@/lib/projects'
import { getAllShots } from '@/lib/shots'

describe('content loaders', () => {
  it('loads the 17 engineering projects with unique slugs', async () => {
    const projects = await getCodingProjects('en')
    expect(projects).toHaveLength(17)
    expect(new Set(projects.map((p) => p.slug)).size).toBe(17)
    expect(projects.every((p) => p.projectType === 'coding')).toBe(true)
  })

  it('loads the 6 design projects', async () => {
    const projects = await getDesignProjects('en')
    expect(projects).toHaveLength(6)
    expect(projects.every((p) => p.projectType === 'design')).toBe(true)
  })

  it('gives every project a title, slug and summary', async () => {
    const all = [...(await getCodingProjects('en')), ...(await getDesignProjects('en'))]
    for (const p of all) {
      expect(p.title, p.file).not.toBe('')
      expect(p.slug, p.file).not.toBe('')
      expect(p.summary, p.file).not.toBe('')
    }
  })

  it('loads the 8 shots', async () => {
    expect(await getAllShots('en')).toHaveLength(8)
  })
})

describe('project ordering', () => {
  it('lists newest first by year, then month', async () => {
    const projects = await getAllProjects('en')
    const stamps = projects.map((p) => p.year * 100 + p.month)
    expect(stamps).toEqual([...stamps].sort((a, b) => b - a))
  })

  it('puts featured projects first when asked', async () => {
    const projects = await getAllProjects('en', { featuredFirst: true })
    const firstPlain = projects.findIndex((p) => !p.featured)
    expect(firstPlain).toBeGreaterThan(0)
    expect(projects.slice(firstPlain).every((p) => !p.featured)).toBe(true)
  })

  it('honours a limit', async () => {
    expect(await getAllProjects('en', { limit: 3 })).toHaveLength(3)
  })

  it('returns all 23 projects without a limit', async () => {
    expect(await getAllProjects('en')).toHaveLength(23)
  })

  it('does not reorder the list it was given', async () => {
    const first = await getAllProjects('en')
    const second = await getAllProjects('en', { featuredFirst: true })
    expect(first).not.toBe(second)
    expect(await getAllProjects('en')).toEqual(first)
  })
})

describe('getProjectBySlug', () => {
  it('finds a project by its frontmatter slug', async () => {
    const project = await getProjectBySlug('en', 'nyc-311-data-mining')
    expect(project?.meta.title).toContain('NYC 311')
    expect(project?.meta.projectType).toBe('coding')
  })

  it('finds a design project and labels it as design', async () => {
    const project = await getProjectBySlug('en', 'nexus-2024')
    expect(project?.meta.projectType).toBe('design')
  })

  it('compiles the body', async () => {
    const project = await getProjectBySlug('en', 'nyc-311-data-mining')
    expect(project?.content).toBeTruthy()
  })

  it('returns null for an unknown slug', async () => {
    expect(await getProjectBySlug('en', 'does-not-exist')).toBeNull()
  })

  it('finds a project by file name as well as by slug', async () => {
    const byFile = await getProjectBySlug('en', 'nyc311')
    const bySlug = await getProjectBySlug('en', 'nyc-311-data-mining')
    expect(byFile?.meta.slug).toBe('nyc-311-data-mining')
    expect(bySlug?.meta.slug).toBe('nyc-311-data-mining')
  })
})

describe('getProjectSlugs', () => {
  it('lists 23 unique slugs', async () => {
    const slugs = await getProjectSlugs()
    expect(new Set(slugs).size).toBe(23)
  })
})

describe('shots', () => {
  it('lists newest first', async () => {
    const years = (await getAllShots('en')).map((s) => s.year)
    expect(years).toEqual([...years].sort((a, b) => b - a))
  })

  it('honours a limit', async () => {
    expect(await getAllShots('en', { limit: 2 })).toHaveLength(2)
  })
})

describe('locale fallback', () => {
  it('serves an Indonesian study where one is written and falls back to English everywhere else', async () => {
    const fs = await import('node:fs')
    const translated = fs.readdirSync('content/id/projects').filter((file) => file.endsWith('.mdx'))
    const projects = await getCodingProjects('id')
    expect(projects).toHaveLength(17)
    for (const project of projects) {
      const isTranslated = translated.includes(project.file)
      expect(project.locale, project.slug).toBe(isTranslated ? 'id' : 'en')
      expect(project.isFallback, project.slug).toBe(!isTranslated)
    }
    expect(translated.length).toBeGreaterThanOrEqual(2)
  })

  it('keeps the slug, year, tools and links of a study the same in both languages', async () => {
    const [english, indonesian] = await Promise.all([getCodingProjects('en'), getCodingProjects('id')])
    for (const project of indonesian.filter((candidate) => !candidate.isFallback)) {
      const source = english.find((candidate) => candidate.file === project.file)
      expect(source, project.file).toBeDefined()
      for (const field of ['slug', 'year', 'month', 'tools', 'cover', 'liveUrl', 'githubUrl', 'reportUrl', 'slidesUrl', 'featured'] as const) {
        expect(project[field], `${project.file}: ${field}`).toEqual(source![field])
      }
      expect(project.title, project.file).not.toBe(source!.title)
    }
  })

  it('marks English content as not a fallback', async () => {
    const projects = await getCodingProjects('en')
    expect(projects.every((p) => !p.isFallback && p.locale === 'en')).toBe(true)
  })

  it('serves a single piece in Indonesian where its title and caption are translated, in English otherwise', async () => {
    const fs = await import('node:fs')
    const translated = fs.readdirSync('content/id/shots').filter((file) => file.endsWith('.mdx'))
    const [english, indonesian] = await Promise.all([getAllShots('en'), getAllShots('id')])
    expect(indonesian).toHaveLength(8)
    for (const shot of indonesian) {
      const isTranslated = translated.includes(shot.file)
      expect(shot.locale, shot.file).toBe(isTranslated ? 'id' : 'en')
      expect(shot.isFallback, shot.file).toBe(!isTranslated)
      // A translation shows the same image as its source.
      expect(shot.images, shot.file).toEqual(english.find((source) => source.file === shot.file)?.images)
    }
  })
})

describe('translated content', () => {
  const doc = (title: string, slug: string) =>
    `---\ntitle: "${title}"\nslug: "${slug}"\nsummary: "S"\nyear: 2026\n---\nBody\n`
  let root: string

  beforeAll(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'content-locale-'))
    for (const dir of ['en/projects', 'en/design', 'en/shots', 'id/projects', 'id/design', 'id/shots']) {
      await fs.mkdir(path.join(root, dir), { recursive: true })
    }
    await fs.writeFile(path.join(root, 'en/projects/a.mdx'), doc('English A', 'a'))
    await fs.writeFile(path.join(root, 'en/projects/b.mdx'), doc('English B', 'b'))
    await fs.writeFile(path.join(root, 'id/projects/a.mdx'), doc('Indonesia A', 'a'))
  })

  afterAll(async () => {
    await fs.rm(root, { recursive: true, force: true })
  })

  it('uses the translation where one exists and English elsewhere', async () => {
    const projects = await getCodingProjects('id', {}, root)
    const a = projects.find((p) => p.slug === 'a')
    const b = projects.find((p) => p.slug === 'b')
    expect(a).toMatchObject({ title: 'Indonesia A', locale: 'id', isFallback: false })
    expect(b).toMatchObject({ title: 'English B', locale: 'en', isFallback: true })
  })

  it('loads a translated case study by slug', async () => {
    const project = await getProjectBySlug('id', 'a', root)
    expect(project?.meta).toMatchObject({ title: 'Indonesia A', locale: 'id', isFallback: false })
  })

  it('fails loudly when a translation changes the slug', async () => {
    await fs.writeFile(path.join(root, 'id/projects/b.mdx'), doc('Indonesia B', 'b-berbeda'))
    await expect(getCodingProjects('id', {}, root)).rejects.toThrow(ContentSlugMismatchError)
    await expect(getCodingProjects('id', {}, root)).rejects.toThrow(/id\/projects\/b\.mdx/)
    await fs.rm(path.join(root, 'id/projects/b.mdx'))
  })

  it('fails loudly when a file has no title or summary', async () => {
    await fs.writeFile(path.join(root, 'en/projects/z.mdx'), '---\nslug: "z"\n---\nBody\n')
    await expect(getCodingProjects('en', {}, root)).rejects.toThrow(ContentFrontmatterError)
    await expect(getCodingProjects('en', {}, root)).rejects.toThrow(/en\/projects\/z\.mdx/)
    await fs.rm(path.join(root, 'en/projects/z.mdx'))
  })
})

describe('case-study bodies', () => {
  it('carry no styling of their own: the template sets them, in both themes', async () => {
    const fs = await import('node:fs')
    const path = await import('node:path')
    const offenders = ['projects', 'design'].flatMap((kind) => {
      const dir = path.join(process.cwd(), 'content', 'en', kind)
      return fs.readdirSync(dir).filter((file) => /className=|style=/.test(fs.readFileSync(path.join(dir, file), 'utf8'))).map((file) => `${kind}/${file}`)
    })
    expect(offenders).toEqual([])
  })
})

