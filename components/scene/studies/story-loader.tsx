'use client'

import dynamic from 'next/dynamic'

/**
 * Loads the scene of one study, each from a file of its own, so a page never
 * downloads the others. It has to be a client component: a dynamic import in
 * a server component does not split what it loads. The server still renders
 * the scene's still frame.
 */
const SCENES: Record<string, React.ComponentType<{ name: string }>> = {
  'agent-hub': dynamic(() => import('@/components/scene/studies/agent-hub/scene').then((file) => file.Scene)),
  'chatbot-pustu': dynamic(() => import('@/components/scene/studies/chatbot-pustu/scene').then((file) => file.Scene)),
  'cirebon-kuring-cafe': dynamic(() => import('@/components/scene/studies/cirebon-kuring-cafe/scene').then((file) => file.Scene)),
  'dehazing-dcp-from-scratch': dynamic(() => import('@/components/scene/studies/dehazing-dcp-from-scratch/scene').then((file) => file.Scene)),
  'ecommerce-trust-simulation': dynamic(() => import('@/components/scene/studies/ecommerce-trust-simulation/scene').then((file) => file.Scene)),
  'absa-financial-news': dynamic(() => import('@/components/scene/studies/absa-financial-news/scene').then((file) => file.Scene)),
  'iconnet-opex-dashboard': dynamic(() => import('@/components/scene/studies/iconnet-opex-dashboard/scene').then((file) => file.Scene)),
  'iconnet-sales-dashboard': dynamic(() => import('@/components/scene/studies/iconnet-sales-dashboard/scene').then((file) => file.Scene)),
  'lockin-password-manager': dynamic(() => import('@/components/scene/studies/lockin-password-manager/scene').then((file) => file.Scene)),
  'myfriends-emergency-sos-app': dynamic(() => import('@/components/scene/studies/myfriends-emergency-sos-app/scene').then((file) => file.Scene)),
  'restaurant-management-system-api': dynamic(() => import('@/components/scene/studies/restaurant-management-system-api/scene').then((file) => file.Scene)),
  'self-driving-car-rl': dynamic(() => import('@/components/scene/studies/self-driving-car-rl/scene').then((file) => file.Scene)),
  sinora: dynamic(() => import('@/components/scene/studies/sinora/scene').then((file) => file.Scene)),
  'smartfarm-tonasa': dynamic(() => import('@/components/scene/studies/smartfarm-tonasa/scene').then((file) => file.Scene)),
}

export function StudyStory({ slug, name }: { slug: string; name: string }) {
  const Scene = SCENES[slug]
  return Scene ? <Scene name={name} /> : null
}
