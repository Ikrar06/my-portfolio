'use client'

import dynamic from 'next/dynamic'
import { StudyStory } from '@/components/scene/studies/story-loader'

/** The landing page's own scenes, each from a file of its own like the studies' (components/scene/studies/story-loader.tsx). */
const FEATURED: Record<string, React.ComponentType<{ name: string }>> = {
  'pokja-ai-rag-assistant': dynamic(() => import('@/components/scene/assistant-scene').then((file) => file.AssistantScene)),
  sulo: dynamic(() => import('@/components/scene/sulo-scene').then((file) => file.SuloScene)),
  'nyc-311-data-mining': dynamic(() => import('@/components/scene/complaints-scene').then((file) => file.ComplaintsScene)),
  'tabe-lontara': dynamic(() => import('@/components/scene/tabe-scene').then((file) => file.TabeScene)),
}

/** The scene of any project, fetched when it is first asked for. */
export function PeekScene({ slug, name }: { slug: string; name: string }) {
  const Scene = FEATURED[slug]
  return Scene ? <Scene name={name} /> : <StudyStory slug={slug} name={name} />
}
