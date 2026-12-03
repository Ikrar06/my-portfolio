'use client'

import { m, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import type { CSSProperties } from 'react'
import { FOLLOW } from '@/lib/motion/springs'

type ExplodedLeanProps = {
  label: string
  children: React.ReactNode
}

/**
 * The frame of figure zero. Opening and closing is CSS (styles/globals.css);
 * this adds where the pointer is over it, -1 to 1 across and down, on a
 * spring, as --px and --py. While the stack is open each plate and its name
 * shift with the pointer by their depth in the stack, so it turns a little
 * under the hand like a thing in space.
 */
export function ExplodedLean({ label, children }: ExplodedLeanProps) {
  const still = useReducedMotion()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const px = useSpring(rawX, FOLLOW)
  const py = useSpring(rawY, FOLLOW)

  const lean = (event: React.PointerEvent<HTMLDivElement>) => {
    if (still || event.pointerType === 'touch') return
    const box = event.currentTarget.getBoundingClientRect()
    rawX.set(((event.clientX - box.left) / box.width) * 2 - 1)
    rawY.set(((event.clientY - box.top) / box.height) * 2 - 1)
  }
  const straighten = () => {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <m.div
      className="exploded"
      role="group"
      tabIndex={0}
      aria-label={label}
      onPointerMove={lean}
      onPointerLeave={straighten}
      style={{ '--px': px, '--py': py } as unknown as CSSProperties}
    >
      {children}
    </m.div>
  )
}
