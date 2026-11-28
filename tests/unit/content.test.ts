import { describe, expect, it } from 'vitest'
import {
  getAllProjects,
  getCodingProjects,
  getDesignProjects,
  getProjectBySlug,
  getProjectSlugs,
} from '@/lib/projects'
import { getAllShots } from '@/lib/shots'

describe('content loaders', () => {
  it('loads the 9 engineering projects with unique slugs', async () => {
    const projects = await getCodingProjects()
    expect(projects).toHaveLength(9)
    expect(new Set(projects.map((p) => p.slug)).size).toBe(9)
    expect(projects.every((p) => p.projectType === 'coding')).toBe(true)
  })

  it('loads the 6 design projects', async () => {
    const projects = await getDesignProjects()
    expect(projects).toHaveLength(6)
    expect(projects.every((p) => p.projectType === 'design')).toBe(true)
  })

  it('gives every project a title, slug and summary', async () => {
    const all = [...(await getCodingProjects()), ...(await getDesignProjects())]
    for (const p of all) {
      expect(p.title, p.file).not.toBe('')
      expect(p.slug, p.file).not.toBe('')
      expect(p.summary, p.file).not.toBe('')
    }
  })

  it('loads the 8 shots', async () => {
    expect(await getAllShots()).toHaveLength(8)
  })
})

describe('project ordering', () => {
  it('lists newest first by year, then month', async () => {
    const projects = await getAllProjects()
    const stamps = projects.map((p) => p.year * 100 + p.month)
    expect(stamps).toEqual([...stamps].sort((a, b) => b - a))
  })

  it('puts featured projects first when asked', async () => {
    const projects = await getAllProjects({ featuredFirst: true })
    const firstPlain = projects.findIndex((p) => !p.featured)
    expect(firstPlain).toBeGreaterThan(0)
    expect(projects.slice(firstPlain).every((p) => !p.featured)).toBe(true)
  })

  it('honours a limit', async () => {
    expect(await getAllProjects({ limit: 3 })).toHaveLength(3)
  })

  it('returns all 15 projects without a limit', async () => {
    expect(await getAllProjects()).toHaveLength(15)
  })

  it('does not reorder the list it was given', async () => {
    const first = await getAllProjects()
    const second = await getAllProjects({ featuredFirst: true })
    expect(first).not.toBe(second)
    expect(await getAllProjects()).toEqual(first)
  })
})

describe('getProjectBySlug', () => {
  it('finds a project by its frontmatter slug', async () => {
    const { meta } = await getProjectBySlug('nyc-311-data-mining')
    expect(meta.title).toContain('NYC 311')
    expect(meta.projectType).toBe('coding')
  })

  it('finds a design project and labels it as design', async () => {
    const { meta } = await getProjectBySlug('nexus-2024')
    expect(meta.projectType).toBe('design')
  })

  it('compiles the body', async () => {
    const { content } = await getProjectBySlug('nyc-311-data-mining')
    expect(content).toBeTruthy()
  })

  it('rejects an unknown slug', async () => {
    await expect(getProjectBySlug('does-not-exist')).rejects.toThrow()
  })
})

describe('getProjectSlugs', () => {
  it('lists 15 unique slugs', async () => {
    const slugs = await getProjectSlugs()
    expect(new Set(slugs).size).toBe(15)
  })
})

describe('shots', () => {
  it('lists newest first', async () => {
    const years = (await getAllShots()).map((s) => s.year)
    expect(years).toEqual([...years].sort((a, b) => b - a))
  })

  it('honours a limit', async () => {
    expect(await getAllShots({ limit: 2 })).toHaveLength(2)
  })
})
