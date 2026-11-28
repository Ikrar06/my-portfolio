// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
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
    expect(links).toHaveLength(16)
    expect(links.map((link) => link.getAttribute('href'))).toEqual(projects.map((project) => `/project/${project.slug}`))
    links.forEach((link, index) => {
      expect(link).toHaveTextContent(projects[index].title)
      expect(link).toHaveTextContent(String(projects[index].year))
      if (projects[index].category) expect(link).toHaveTextContent(projects[index].category)
    })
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
    const shots = screen.getByRole('list', { name: en.index.shots })
    expect(within(shots).getAllByRole('listitem')).toHaveLength(archive.shots.length)
    for (const image of container.querySelectorAll('img')) {
      expect(image.getAttribute('alt')).toMatch(/\S/)
      expect(Number(image.getAttribute('width'))).toBeGreaterThan(0)
    }
    expect(within(shots).getByText(archive.shots[0].title)).toBeInTheDocument()
  })
})
