'use client'

import { lookAt } from '@/lib/motion/eye-follow'

/**
 * The hero's actions. Under a pointer Sel looks at them by itself, because its
 * eyes follow the pointer; here the same is done for whoever tabs to the
 * first one.
 */
export function HeroActions({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex flex-wrap gap-3"
      onFocus={(event) => {
        if (event.target.matches('[data-variant="primary"]:focus-visible')) lookAt(event.target)
      }}
      onBlur={() => lookAt(null)}
    >
      {children}
    </div>
  )
}
