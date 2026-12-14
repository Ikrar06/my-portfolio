'use client'

import { useMotionValue, useReducedMotion, useSpring, type MotionValue } from 'motion/react'
import { useEffect, type RefObject } from 'react'
import { FOLLOW, PART } from '@/lib/motion/springs'

export type FigureOpen = {
  /** How far the figure has come apart, from 0 (whole) to 1 (open), on a spring. */
  open: MotionValue<number>
  /** Where the pointer is over the figure, from -1 to 1 across and down; 0 when it is elsewhere. */
  px: MotionValue<number>
  py: MotionValue<number>
}

const hovers = () => typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover)').matches

/**
 * Opens a figure the way figure zero opens: while the pointer is over the
 * entry it belongs to (the nearest data-figure-scope), or while anything in
 * that entry has keyboard focus. A screen without hover opens and closes it
 * with a tap on the figure. The figure says what opening does to its parts,
 * in CSS, from --open; parts that lean with the pointer read --px and --py.
 * A figure that does not open listens to nothing.
 */
export function useFigureOpen(ref: RefObject<HTMLElement | null>, opens = true): FigureOpen {
  const still = useReducedMotion()
  const open = useSpring(0, PART)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const px = useSpring(rawX, FOLLOW)
  const py = useSpring(rawY, FOLLOW)

  useEffect(() => {
    const figure = ref.current
    if (!figure || !opens) return
    const scope = (figure.closest('[data-figure-scope]') as HTMLElement | null) ?? figure
    let pointed = false
    let focused = false
    let tapped = false

    const settle = () => {
      const target = pointed || focused || tapped ? 1 : 0
      figure.toggleAttribute('data-open', target === 1)
      if (still) open.jump(target)
      else open.set(target)
    }
    const enter = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      pointed = true
      settle()
    }
    const leave = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      pointed = false
      settle()
    }
    const focus = () => {
      focused = true
      settle()
    }
    const blur = (event: FocusEvent) => {
      if (scope.contains(event.relatedTarget as Node | null)) return
      focused = false
      settle()
    }
    const tap = () => {
      if (hovers()) return
      tapped = !tapped
      settle()
    }
    const lean = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || still) return
      const box = figure.getBoundingClientRect()
      rawX.set(((event.clientX - box.left) / box.width) * 2 - 1)
      rawY.set(((event.clientY - box.top) / box.height) * 2 - 1)
    }
    const straighten = () => {
      rawX.set(0)
      rawY.set(0)
    }

    scope.addEventListener('pointerenter', enter)
    scope.addEventListener('pointerleave', leave)
    scope.addEventListener('focusin', focus)
    scope.addEventListener('focusout', blur)
    figure.addEventListener('click', tap)
    figure.addEventListener('pointermove', lean)
    figure.addEventListener('pointerleave', straighten)
    return () => {
      scope.removeEventListener('pointerenter', enter)
      scope.removeEventListener('pointerleave', leave)
      scope.removeEventListener('focusin', focus)
      scope.removeEventListener('focusout', blur)
      figure.removeEventListener('click', tap)
      figure.removeEventListener('pointermove', lean)
      figure.removeEventListener('pointerleave', straighten)
    }
  }, [ref, opens, open, rawX, rawY, still])

  return { open, px, py }
}
