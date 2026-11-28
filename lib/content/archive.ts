import type { Locale } from '@/i18n/routing'
import { getDesignProjects } from '@/lib/projects'
import { getAllShots } from '@/lib/shots'
import { resolveImage, type ResolvedImage } from './images'

export type ArchiveStudy = { slug: string; title: string; year: number; category: string; cover: ResolvedImage | null }
export type ArchiveShot = { title: string; year: number; caption?: string; image: ResolvedImage }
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
      cover: project.cover ? await resolveImage(project.cover, publicDir) : null,
    })),
  )
  const pieces = await Promise.all(
    shots.map(async (shot): Promise<ArchiveShot[]> => {
      const image = shot.images[0] ? await resolveImage(shot.images[0], publicDir) : null
      return image ? [{ title: shot.title, year: shot.year, ...(shot.caption ? { caption: shot.caption } : {}), image }] : []
    }),
  )

  return { studies, shots: pieces.flat() }
}
