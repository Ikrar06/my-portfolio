import Image from 'next/image'
import { featuredScene, type FeaturedGround } from '@/components/scene/featured'
import { Morph } from '@/components/motion/morph'
import { SceneHold } from '@/components/scene/scene-hold'
import type { GalleryImage } from '@/lib/content/galleries'
import { groundClass } from '@/lib/content/images'

/**
 * The picture a case study opens with, for the three projects that have a
 * scene drawn in code: the same scene the landing page shows on the project's
 * card, on the same ground, so the study is entered through the picture that
 * led to it. Decoration, like there; what it shows is said in the text.
 */
export function StudyScene({ slug, name }: { slug: string; name: string }) {
  const scene = featuredScene(slug, name, 'eager')
  if (!scene) return null
  return (
    <SceneCard ground={scene.ground} slug={slug} name={name}>
      {scene.visual}
    </SceneCard>
  )
}

function SceneCard({ ground, slug, name, children }: { ground: FeaturedGround; slug: string; name: string; children: React.ReactNode }) {
  return (
    <Morph part="card" slug={slug}>
      <div data-ground={ground} data-holds data-study-scene className="study-scene">
        <div data-visual className="work-card-visual">
          <Morph part="scene" slug={slug}>
            {children}
          </Morph>
        </div>
        <SceneHold name={name} />
      </div>
    </Morph>
  )
}

type StudyCoverProps = {
  cover: GalleryImage | null
  alt: string
}

/**
 * The cover image of a study, if its file exists, with the study's words for
 * it. No placeholder stands in for a screenshot that has not been made.
 */
export function StudyCover({ cover, alt }: StudyCoverProps) {
  if (!cover) return null

  return (
    <figure data-cover data-reveal className="mt-12 md:mt-16">
      <div className={`study-picture overflow-clip ${groundClass(cover)}`}>
        <Image src={cover.src} alt={alt} width={cover.width} height={cover.height} preload sizes="(min-width: 80rem) 75rem, 100vw" className="h-auto w-full" />
      </div>
      {cover.caption ? <figcaption className="mt-3 text-small text-muted text-pretty">{cover.caption}</figcaption> : null}
    </figure>
  )
}
