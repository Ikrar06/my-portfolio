import Image from 'next/image'
import { featuredScene, type FeaturedGround } from '@/components/scene/featured'
import { SceneHold } from '@/components/scene/scene-hold'
import { groundClass, type ResolvedImage } from '@/lib/content/images'

/**
 * The picture a case study opens with, for the three projects that have a
 * scene drawn in code: the same scene the landing page shows on the project's
 * card, on the same ground, so the study is entered through the picture that
 * led to it. Decoration, like there; what it shows is said in the text.
 */
export function StudyScene({ slug, name }: { slug: string; name: string }) {
  const scene = featuredScene(slug, name)
  if (!scene) return null
  return (
    <SceneCard ground={scene.ground} name={name}>
      {scene.visual}
    </SceneCard>
  )
}

function SceneCard({ ground, name, children }: { ground: FeaturedGround; name: string; children: React.ReactNode }) {
  return (
    <div data-ground={ground} data-holds data-study-scene className="study-scene">
      <div data-visual className="work-card-visual">
        {children}
      </div>
      <SceneHold name={name} />
    </div>
  )
}

type StudyCoverProps = {
  cover: ResolvedImage | null
  alt: string
}

/**
 * The cover image of a study, if its file exists. No placeholder stands in
 * for a screenshot that has not been made.
 */
export function StudyCover({ cover, alt }: StudyCoverProps) {
  if (!cover) return null

  return (
    <div data-cover data-reveal className={`study-picture mt-12 overflow-clip md:mt-16 ${groundClass(cover)}`}>
      <Image src={cover.src} alt={alt} width={cover.width} height={cover.height} preload sizes="(min-width: 80rem) 75rem, 100vw" className="h-auto w-full" />
    </div>
  )
}
