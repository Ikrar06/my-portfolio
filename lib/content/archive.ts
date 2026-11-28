import type { Locale } from '@/i18n/routing'
import { getDesignProjects } from '@/lib/projects'
import { getAllShots } from '@/lib/shots'
import { resolveImage, type ResolvedImage } from './images'

/** `locale` is the language the title and caption are written in, which on /id may still be English. */
export type ArchiveStudy = { slug: string; title: string; year: number; category: string; locale: Locale; cover: ResolvedImage | null }
export type ArchiveShot = { title: string; year: number; locale: Locale; caption?: string; image: ResolvedImage }
export type DesignArchiveData = { studies: ArchiveStudy[]; shots: ArchiveShot[] }

/**
 * What the design archive shows: the design case studies with their covers,
 * and the single pieces. A study whose cover file is missing is listed
 * without one; a single piece with no image that exists is left out.
 */
export async function loadDesignArchive(locale: Locale, publicDir?: string): Promise<DesignArchiveData> {
  const [projects, shots] = await Promise.all([getDesignProjects(locale), getAllShots(locale)])

  const studies = await Promise.all(
    projects.map(async (project) => ({
      slug: project.slug,
      title: project.title,
      year: project.year,
      category: project.category,
      locale: project.locale,
      cover: project.cover ? await resolveImage(project.cover, publicDir) : null,
    })),
  )
  const pieces = await Promise.all(
    shots.map(async (shot): Promise<ArchiveShot[]> => {
      const image = shot.images[0] ? await resolveImage(shot.images[0], publicDir) : null
      return image ? [{ title: shot.title, year: shot.year, locale: shot.locale, ...(shot.caption ? { caption: shot.caption } : {}), image }] : []
    }),
  )

  return { studies, shots: pieces.flat() }
}
