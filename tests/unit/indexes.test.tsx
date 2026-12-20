// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { DesignArchive } from '@/components/case-study/design-archive'
import { ProjectList } from '@/components/case-study/project-list'
import { loadDesignArchive } from '@/lib/content/archive'
import { getCodingProjects } from '@/lib/projects'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
}))

const wrap = (node: React.ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      {node}
    </NextIntlClientProvider>,
  )

describe('ProjectList', () => {
  it('lists every engineering study once, newest first, as a link with its title, kind and year', async () => {
    const projects = await getCodingProjects('en')
    wrap(<ProjectList title={en.pages.projectIndex} lead={en.index.projectLead} projects={projects} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(en.pages.projectIndex)
    expect(screen.getByText(en.index.projectLead)).toBeInTheDocument()
    const links = within(screen.getByRole('list')).getAllByRole('link')
    expect(links).toHaveLength(17)
    expect(links.map((link) => link.getAttribute('href'))).toEqual(projects.map((project) => `/project/${project.slug}`))
    links.forEach((link, index) => {
      expect(link).toHaveTextContent(projects[index].title)
      expect(link).toHaveTextContent(String(projects[index].year))
      if (projects[index].category) expect(link).toHaveTextContent(projects[index].category)
    })
    for (const link of links) expect(link.innerHTML).not.toMatch(/line-clamp/)
    const years = projects.map((project) => project.year)
    expect(years).toEqual([...years].sort((a, b) => b - a))
  })
})

describe('DesignArchive', () => {
  it('loads the six studies with their covers and the single pieces with their images, leaving out files that are missing', async () => {
    const archive = await loadDesignArchive('en')
    expect(archive.studies).toHaveLength(6)
    expect(archive.shots.length).toBeGreaterThanOrEqual(1)
    for (const shot of archive.shots) expect(shot.image.width).toBeGreaterThan(0)
  })

  it('shows each study as a link with its cover, title and year, then the single pieces with their captions', async () => {
    const archive = await loadDesignArchive('en')
    const { container } = wrap(<DesignArchive title={en.pages.designIndex} lead={en.index.designLead} archive={archive} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(en.pages.designIndex)
    const studies = screen.getByRole('list', { name: en.index.studies })
    const links = within(studies).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(archive.studies.map((study) => `/design/${study.slug}`))
    links.forEach((link, index) => {
      expect(link).toHaveTextContent(archive.studies[index].title)
      expect(link).toHaveTextContent(String(archive.studies[index].year))
    })
    for (const link of links) expect(link.querySelector('svg.arrow-slide')).not.toBeNull()
    const shots = screen.getByRole('list', { name: en.index.shots })
    expect(within(shots).getAllByRole('listitem')).toHaveLength(archive.shots.length)
    for (const image of container.querySelectorAll('img')) expect(Number(image.getAttribute('width'))).toBeGreaterThan(0)
    // A cover sits inside a link that already carries the title, so it is decoration; a single piece is described.
    for (const cover of studies.querySelectorAll('img')) expect(cover).toHaveAttribute('alt', '')
    for (const piece of shots.querySelectorAll('img')) expect(piece.getAttribute('alt')).toMatch(/\S/)
    expect(within(shots).getByText(archive.shots[0].title)).toBeInTheDocument()
  })

  it('loads the first row of covers at once, since they are what the page opens on, and the rest when they come near', async () => {
    const archive = await loadDesignArchive('en')
    const { container } = wrap(<DesignArchive title={en.pages.designIndex} lead={en.index.designLead} archive={archive} />)
    const covers = [...container.querySelectorAll('ul[aria-labelledby="archive-studies"] img')]
    expect(covers.length).toBeGreaterThan(3)
    expect(covers.slice(0, 3).map((cover) => cover.getAttribute('loading'))).not.toContain('lazy')
    expect(covers.slice(3).every((cover) => cover.getAttribute('loading') === 'lazy')).toBe(true)
  })

  it('marks each title and caption on the Indonesian archive with the language it is written in', async () => {
    const archive = await loadDesignArchive('id')
    render(
      <NextIntlClientProvider locale="id" messages={id}>
        <DesignArchive title={id.pages.designIndex} lead={id.index.designLead} archive={archive} />
      </NextIntlClientProvider>,
    )
    const links = within(screen.getByRole('list', { name: id.index.studies })).getAllByRole('link')
    links.forEach((link, index) => expect(link).toHaveAttribute('lang', archive.studies[index].locale))
    const pieces = within(screen.getByRole('list', { name: id.index.shots })).getAllByRole('listitem')
    pieces.forEach((piece, index) => expect(piece).toHaveAttribute('lang', archive.shots[index].locale))
    // Whatever has no Indonesian text yet is English, never unmarked.
    for (const item of [...archive.studies, ...archive.shots]) expect(['id', 'en']).toContain(item.locale)
  })
})
