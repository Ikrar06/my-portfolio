'use client'

import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { useCalm } from '@/lib/motion/calm'

/**
 * Motion for the whole site. Only the animation features are loaded (no
 * layout or drag), and a visitor who asks for less motion gets none of the
 * transform motion: each part is simply where it ends up.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const calm = useCalm()
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={calm ? 'always' : 'user'}>{children}</MotionConfig>
    </LazyMotion>
  )
}
