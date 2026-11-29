import type { Locale } from '@/i18n/routing'
import { getCodingProjects, getDesignProjects, getProjectBySlug, type ProjectMeta } from '@/lib/projects'
import { getDownloads, type Downloads } from '@/lib/github/downloads'
import { resolveClip, type Clip } from './clips'
import { getGalleries, type Gallery } from './galleries'
import type { Heading } from './headings'
import { resolveImage, type ResolvedImage } from './images'

export type StudySection = 'project' | 'design'
export type Neighbour = { slug: string; title: string }

export type Study = {
  meta: ProjectMeta
  /** The compiled body of the case study. */
  content: React.ReactElement
  /** Its level-2 headings, for the table of contents. */
  headings: readonly Heading[]
  /** The cover image, when the frontmatter names one and the file exists. */
  cover: ResolvedImage | null
  galleries: readonly Gallery[]
  /** Release downloads counted by GitHub, when the study names a repository and GitHub answered. */
  downloads: Downloads | null
  /** A short recording of the thing working, when the study names one and the file exists. */
  clip: Clip | null
  /** The studies before and after this one in its section, newest first. */
  previous: Neighbour | null
  next: Neighbour | null
}

const TYPE: Record<StudySection, ProjectMeta['projectType']> = { project: 'coding', design: 'design' }

/**
 * Everything a case-study page shows, or null when the slug is not a study of
 * that section (a design slug under /project is not this page's).
 */
export async function loadStudy(locale: Locale, slug: string, section: StudySection, publicDir?: string): Promise<Study | null> {
  const project = await getProjectBySlug(locale, slug)
  if (!project || project.meta.projectType !== TYPE[section]) return null

  const [cover, galleries, siblings, downloads, clip] = await Promise.all([
    project.meta.cover ? resolveImage(project.meta.cover, publicDir) : null,
    getGalleries(project.meta, publicDir),
    section === 'project' ? getCodingProjects(locale) : getDesignProjects(locale),
    project.meta.releases ? getDownloads(project.meta.releases) : null,
    resolveClip(project.meta.clip, publicDir),
  ])
  const at = siblings.findIndex((sibling) => sibling.slug === project.meta.slug)
  const neighbour = (index: number): Neighbour | null => {
    const sibling = at === -1 ? undefined : siblings[index]
    return sibling ? { slug: sibling.slug, title: sibling.title } : null
  }

  return { ...project, cover, galleries, downloads, clip, previous: neighbour(at - 1), next: neighbour(at + 1) }
}
