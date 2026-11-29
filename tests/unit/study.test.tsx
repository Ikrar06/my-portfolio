// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { loadStudy } from '@/lib/content/study'
import { getCodingProjects } from '@/lib/projects'
import { getAllProjects, getProjectBySlug } from '@/lib/mdx'

describe('loadStudy', () => {
  it('is null for a slug that belongs to the other section, or to none', async () => {
    expect(await loadStudy('en', 'gdgoc', 'project')).toBeNull()
    expect(await loadStudy('en', 'sulo', 'design')).toBeNull()
    expect(await loadStudy('en', 'no-such-study', 'project')).toBeNull()
  })

  it('never heads a section of a study with the labels of its own summary: the summary is the short version, the body says more', async () => {
    const generic = /^(the )?(problem|approach|solution|result|results|masalah(nya)?|pendekatan(nya)?|solusi(nya)?|hasil(nya)?)$/i
    for (const locale of ['en', 'id'] as const) {
      for (const project of await getAllProjects(locale)) {
        const study = await getProjectBySlug(locale, project.slug)
        const repeated = study!.headings.map((heading) => heading.text).filter((text) => generic.test(text.trim()))
        // One such heading in a long study ("Results" after "Methodology") is ordinary; two or more is the summary over again.
        expect(repeated.length, `${locale} ${project.slug}: ${repeated.join(', ')}`).toBeLessThan(2)
      }
    }
  })

  it('lists the sections of the body, and the body carries the same ids', async () => {
    const study = await loadStudy('en', 'sulo', 'project')
    expect(study?.headings.map((heading) => heading.text)).toEqual(['Coursework scattered across course pages', 'How it earns trust', 'What a student gets'])
    const { container } = render(study!.content)
    const ids = [...container.querySelectorAll('h2')].map((heading) => heading.id)
    expect(ids).toEqual(study!.headings.map((heading) => heading.id))
  })

  it('gives every study a table of contents whose targets exist and are unique', async () => {
    for (const project of await getCodingProjects('en')) {
      const study = await loadStudy('en', project.slug, 'project')
      const { container, unmount } = render(study!.content)
      const ids = [...container.querySelectorAll('h2')].map((heading) => heading.id)
      expect(ids, project.slug).toEqual(study!.headings.map((heading) => heading.id))
      expect(new Set(ids).size, project.slug).toBe(ids.length)
      unmount()
    }
  })

  it('never lets the body add a second top-level heading', async () => {
    const study = await loadStudy('en', 'eduquest-educational-app-design', 'design')
    const { container } = render(study!.content)
    expect(container.querySelectorAll('h1')).toHaveLength(0)
  })

  it('finds the cover when its file exists and reports none when it does not', async () => {
    expect((await loadStudy('en', 'sulo', 'project'))?.cover).toMatchObject({ src: '/images/sulo/hero.png' })
    expect((await loadStudy('en', 'dehazing-dcp-from-scratch', 'project'))?.cover).toBeNull()
    expect((await loadStudy('en', 'cirebon-kuring-cafe', 'project'))?.cover).toMatchObject({ src: '/images/cirebon-kuring/cover.png', width: 1920, height: 1080 })
    expect((await loadStudy('en', 'pokja-ai-rag-assistant', 'project'))?.cover).toBeNull()
  })

  it('shows no gallery for a study that names no images', async () => {
    expect((await loadStudy('en', 'dehazing-dcp-from-scratch', 'project'))?.galleries).toEqual([])
    expect((await loadStudy('en', 'pokja-ai-rag-assistant', 'project'))?.galleries).toEqual([])
  })

  it('keeps the galleries of a design study, without the images that are missing', async () => {
    const saung = await loadStudy('en', 'saung', 'design')
    expect(saung?.galleries.length).toBeGreaterThan(0)
    for (const gallery of saung!.galleries) for (const image of gallery.images) expect(image.width).toBeGreaterThan(0)
  })

  it('names the studies on either side, in the order of the index', async () => {
    const order = (await getCodingProjects('en')).map((project) => project.slug)
    const at = order.indexOf('sulo')
    const study = await loadStudy('en', 'sulo', 'project')
    expect(study?.previous?.slug ?? null).toBe(order[at - 1] ?? null)
    expect(study?.next?.slug ?? null).toBe(order[at + 1] ?? null)
    const first = await loadStudy('en', order[0], 'project')
    expect(first?.previous).toBeNull()
  })
})
