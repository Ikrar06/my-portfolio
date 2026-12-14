import { AssistantScene } from '@/components/scene/assistant-scene'
import { ComplaintsScene } from '@/components/scene/complaints-scene'
import { STUDY_GROUNDS } from '@/components/scene/studies/registry'
import { StudyStory } from '@/components/scene/studies/story-loader'
import { SuloScene } from '@/components/scene/sulo-scene'

/** What a featured project's card stands on (styles/brand.css, "Roles"). */
export type FeaturedGround = 'contrast' | 'signal' | 'surface'

type Featured = { ground: FeaturedGround; visual: (name: string) => React.ReactNode }

/**
 * The three projects that have a scene drawn in code, the ground each stands
 * on and the scene itself. The landing page shows them on its cards and each
 * project's case study opens with the same one, so the two are one picture.
 */
const FEATURED: Record<string, Featured> = {
  'pokja-ai-rag-assistant': { ground: 'contrast', visual: () => <AssistantScene /> },
  sulo: { ground: 'signal', visual: (name) => <SuloScene name={name} /> },
  'nyc-311-data-mining': { ground: 'surface', visual: () => <ComplaintsScene /> },
}

/**
 * The scene a project's case study opens with, or null when it has none: the
 * landing page's own for the three featured projects, and for the others the
 * one drawn for the study alone. `name` is what the project is called in it.
 */
export function featuredScene(slug: string, name: string): { ground: FeaturedGround; visual: React.ReactNode } | null {
  const featured = FEATURED[slug]
  if (featured) return { ground: featured.ground, visual: featured.visual(name) }
  const ground = STUDY_GROUNDS[slug]
  return ground ? { ground, visual: <StudyStory slug={slug} name={name} /> } : null
}

/** Whether a project has a scene drawn in code. */
export const hasScene = (slug: string): boolean => slug in FEATURED || slug in STUDY_GROUNDS

/** Whether the project's scene already ends on its own picture, so its cover is not shown again under it. */
export const isFeatured = (slug: string): boolean => slug in FEATURED
