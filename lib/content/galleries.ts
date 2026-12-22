import type { ProjectMeta } from '@/lib/mdx'
import { resolveImage, type ResolvedImage } from './images'

/** The plain image lists of a case study, in the order the page shows them. */
export const GALLERY_KINDS = [
  'final',
  'applications',
  'explorations',
  'brandMaterials',
  'campaigns',
  'socialPosts',
  'socialMediaSections',
  'eventMaterials',
  'eventPromotion',
  'eventDocumentation',
] as const

export type GalleryKind = (typeof GALLERY_KINDS)[number]
export type GallerySource = Pick<ProjectMeta, GalleryKind> & { captions?: Record<string, string> }
export type GalleryImage = ResolvedImage & { caption?: string }

export type Gallery = {
  /** Unique on the page. */
  key: string
  kind: GalleryKind
  /** A title from the content itself; without one the page uses the kind's own label. */
  title?: string
  description?: string
  images: GalleryImage[]
}

type Entry = { src: string; caption?: string }

async function resolveEntries(entries: readonly Entry[], publicDir?: string): Promise<GalleryImage[]> {
  const resolved = await Promise.all(
    entries.map(async ({ src, caption }) => {
      const image = await resolveImage(src, publicDir)
      return image ? [caption ? { ...image, caption } : image] : []
    }),
  )
  return resolved.flat()
}

/** The galleries without images the page shows elsewhere already; one left with none is gone. */
export const withoutImages = (galleries: readonly Gallery[], shown: ReadonlySet<string>): Gallery[] =>
  galleries.map((gallery) => ({ ...gallery, images: gallery.images.filter(({ src }) => !shown.has(src)) })).filter((gallery) => gallery.images.length > 0)

/**
 * The galleries a case study can actually show. An image whose file is
 * missing is left out, and so is a gallery left with no image, so a study
 * whose screenshots have not arrived yet shows nothing broken and no empty heading.
 */
export async function getGalleries(source: GallerySource, publicDir?: string): Promise<Gallery[]> {
  const pending = GALLERY_KINDS.flatMap((kind): Array<Promise<Gallery>> => {
    if (kind === 'socialMediaSections') {
      return (source.socialMediaSections ?? []).map(async (section, index) => ({
        key: `${kind}-${index}`,
        kind,
        title: section.title || undefined,
        description: section.description || undefined,
        images: await resolveEntries((section.images ?? []).map((src, at) => ({ src, caption: section.captions?.[at] })), publicDir),
      }))
    }
    return [(async () => ({ key: kind, kind, images: await resolveEntries((source[kind] ?? []).map((src) => ({ src, caption: source.captions?.[src] })), publicDir) }))()]
  })

  const galleries = await Promise.all(pending)
  return galleries
    .filter((gallery) => gallery.images.length > 0)
    .map(({ title, description, ...gallery }) => ({ ...gallery, ...(title ? { title } : {}), ...(description ? { description } : {}) }))
}
