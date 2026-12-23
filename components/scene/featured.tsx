import { AssistantScene } from '@/components/scene/assistant-scene'
import { ComplaintsScene } from '@/components/scene/complaints-scene'
import { STUDY_GROUNDS } from '@/components/scene/studies/registry'
import { StudyStory } from '@/components/scene/studies/story-loader'
import { SuloScene } from '@/components/scene/sulo-scene'
import { TabeScene } from '@/components/scene/tabe-scene'

/** What a featured project's card stands on (styles/brand.css, "Roles"). */
export type FeaturedGround = 'contrast' | 'signal' | 'surface'

/** When a scene's own pictures are fetched: at once where it opens the page, else once they are near. */
export type SceneLoading = 'eager' | 'lazy'

type Featured = { ground: FeaturedGround; visual: (name: string, loading: SceneLoading) => React.ReactNode }

/**
 * The projects that have a scene drawn for the landing page, the ground each
 * stands on and the scene itself. The landing page shows the featured ones on
 * its cards (data/work.ts) and each project's case study opens with the same
 * one, so the two are one picture. NYC 311 left the cards for the list, and
 * its study keeps the scene that was drawn for it.
 */
const FEATURED: Record<string, Featured> = {
  'pokja-ai-rag-assistant': { ground: 'contrast', visual: () => <AssistantScene /> },
  sulo: { ground: 'signal', visual: (name, loading) => <SuloScene name={name} loading={loading} /> },
  'nyc-311-data-mining': { ground: 'surface', visual: () => <ComplaintsScene /> },
  'tabe-lontara': { ground: 'surface', visual: (name, loading) => <TabeScene name={name} loading={loading} /> },
}

/**
 * The scene a project's case study opens with, or null when it has none: the
 * landing page's own for the projects above, and for the others the
 * one drawn for the study alone. `name` is what the project is called in it.
 */
export function featuredScene(slug: string, name: string, loading: SceneLoading = 'lazy'): { ground: FeaturedGround; visual: React.ReactNode } | null {
  const featured = FEATURED[slug]
  if (featured) return { ground: featured.ground, visual: featured.visual(name, loading) }
  const ground = STUDY_GROUNDS[slug]
  return ground ? { ground, visual: <StudyStory slug={slug} name={name} /> } : null
}

/** What a project's scene stands on, or undefined when it has none. */
export const groundOf = (slug: string): FeaturedGround | undefined => FEATURED[slug]?.ground ?? STUDY_GROUNDS[slug]

/** Whether a project has a scene drawn in code. */
export const hasScene = (slug: string): boolean => slug in FEATURED || slug in STUDY_GROUNDS

/** Whether the project's scene already ends on its own picture, so its cover is not shown again under it. */
export const isFeatured = (slug: string): boolean => slug in FEATURED
