// @vitest-environment jsdom
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { render } from '@testing-library/react'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getAllProjects, getProjectBySlug } from '@/lib/mdx'
import { resolveImage } from '@/lib/content/images'

let root = ''

const BODY = [
  '# The body opens with a title',
  '',
  '## Why top_k matters',
  '',
  '## Tom &amp; Jerry',
  '',
  '## The **shared** `core_lib` and [its apps](https://example.com)',
  '',
  '## Results',
  '',
  '````md',
  '```',
  '## Not a heading: inside a nested fence',
  '```',
  '````',
  '',
  '{/* ## Not a heading: inside a comment */}',
  '',
  '> ## Quoted section',
  '',
  'Setext section',
  '--------------',
  '',
  '### A detail, not a section',
  '',
  '## Results',
  '',
].join('\n')

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'study-headings-'))
  for (const dir of ['en/projects', 'en/design', 'en/shots', 'id/projects', 'id/design', 'id/shots']) fs.mkdirSync(path.join(root, dir), { recursive: true })
  const real = fs.readFileSync(path.join(process.cwd(), 'content/en/projects/sulo.mdx'), 'utf8')
  const frontmatter = real.match(/^---\n[\s\S]*?\n---\n/)![0].replace(/^slug: .*$/m, 'slug: "tricky"')
  fs.writeFileSync(path.join(root, 'en/projects/tricky.mdx'), `${frontmatter}\n${BODY}`)
})

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

const sections = (container: HTMLElement) => [...container.querySelectorAll('h2')].map((heading) => ({ id: heading.id, text: heading.textContent }))

describe('the table of contents of a case study', () => {
  it('lists exactly the sections the page renders, with the words a reader sees and ids that exist', async () => {
    const study = await getProjectBySlug('en', 'tricky', root)
    const { container } = render(study!.content)
    expect(study!.headings).toEqual(sections(container))
    expect(study!.headings.map((heading) => heading.text)).toEqual([
      'The body opens with a title',
      'Why top_k matters',
      'Tom & Jerry',
      'The shared core_lib and its apps',
      'Results',
      'Quoted section',
      'Setext section',
      'Results',
    ])
  })

  it('keeps identifiers and entities intact in ids, and tells repeated sections apart', async () => {
    const study = await getProjectBySlug('en', 'tricky', root)
    const ids = study!.headings.map((heading) => heading.id)
    expect(ids).toContain('why-top-k-matters')
    expect(ids).toContain('tom-jerry')
    expect(ids).toContain('the-shared-core-lib-and-its-apps')
    expect(ids.filter((id) => id.startsWith('results'))).toEqual(['results', 'results-2'])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('renders the same ids every time the compiled body is rendered', async () => {
    const study = await getProjectBySlug('en', 'tricky', root)
    const first = render(study!.content)
    const once = sections(first.container)
    first.unmount()
    expect(sections(render(study!.content).container)).toEqual(once)
  })

  it('holds for every real study, design work included', async () => {
    for (const project of await getAllProjects('en')) {
      const study = await getProjectBySlug('en', project.slug)
      const { container, unmount } = render(study!.content)
      expect(study!.headings, project.slug).toEqual(sections(container))
      expect(container.querySelectorAll('h1'), project.slug).toHaveLength(0)
      unmount()
    }
  })
})

describe('images the studies name', () => {
  it('all exist with the exact spelling of their path, apart from the four known to be missing', async () => {
    const named = (await getAllProjects('en')).flatMap((project) => [
      project.cover,
      ...project.final, ...project.applications, ...project.explorations, ...project.socialPosts, ...project.campaigns,
      ...project.brandMaterials, ...project.eventMaterials, ...project.eventDocumentation, ...project.eventPromotion,
      ...project.socialMediaSections.flatMap((section) => section.images ?? []),
    ]).filter((src) => src !== '')
    expect(named.length).toBeGreaterThan(100)
    const missing: string[] = []
    for (const src of new Set(named)) if ((await resolveImage(src)) === null) missing.push(src)
    expect(missing.sort()).toEqual(['/images/nexus/LIVEREPORT.png', '/images/saung/beranda.png', '/images/saung/pesanpengambilan.png', '/images/saung/tukar.png'])
  })
})
