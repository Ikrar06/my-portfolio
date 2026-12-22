'use client'

import { animate, m, useMotionTemplate, useMotionValue } from 'motion/react'
import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react'
import { Peek } from '@/components/landing/peek'
import { useCalm } from '@/lib/motion/calm'
import { spring } from '@/lib/motion/tokens'

/** Pixels the block reaches past the list at both ends, so the spring can overshoot the first and the last row. */
const SLACK = 16
/** Fainter than this the block is gone, and appears on the next row instead of sliding to it. */
const GONE = 0.05

type WorkListProps = { label: string; className?: string; children: React.ReactNode }

/**
 * The list of other projects and the one highlight its rows share. The block
 * appears on the row the pointer comes in on, slides to every row after that
 * and fades when the pointer leaves; the keyboard moves the same block. It is
 * as tall as the list and shows only the band of one row, so it changes place
 * and height without laying anything out. Each edge is a spring of its own
 * that keeps its speed when it is sent elsewhere halfway.
 */
export function WorkList({ label, className = '', children }: WorkListProps) {
  const list = useRef<HTMLDivElement>(null)
  const block = useRef<HTMLDivElement>(null)
  const active = useRef<HTMLElement | null>(null)
  const pointed = useRef<HTMLElement | null>(null)
  /** The marked row once more, for the picture that stands on it. */
  const [row, setRow] = useState<HTMLElement | null>(null)
  const pointer = useMotionValue(0)
  const lessMotion = useCalm()
  const above = useMotionValue(0)
  const below = useMotionValue(0)
  const clipPath = useMotionTemplate`inset(${above}px 0px ${below}px 0px round var(--radius-button))`

  /** Marks one row, or none. `slide` is false when the block has no row to come from. */
  const mark = (row: HTMLElement | null, slide: boolean) => {
    if (!block.current || !list.current) return
    active.current?.removeAttribute('data-active')
    active.current = row
    row?.setAttribute('data-active', '')
    block.current.toggleAttribute('data-on', row !== null)
    if (!row) return
    // The rules above and under the row are covered with it.
    const top = row.offsetTop - 1 + SLACK
    const bottom = list.current.offsetHeight - row.offsetTop - row.offsetHeight + SLACK
    if (slide && !lessMotion) {
      animate(above, top, spring.ui)
      animate(below, bottom, spring.ui)
    } else {
      above.jump(top)
      below.jump(bottom)
    }
  }

  const go = (row: HTMLElement | null) => {
    if (row === active.current || !block.current) return
    mark(row, Number(getComputedStyle(block.current).opacity) > GONE)
    setRow(row)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !list.current) return
    pointer.set(event.clientX - list.current.getBoundingClientRect().left)
  }

  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    onPointerMove(event)
    pointed.current = (event.target as Element).closest('li')
    if (pointed.current) go(pointed.current)
  }
  const onPointerLeave = () => {
    pointed.current = null
    go(list.current?.querySelector(':focus-visible')?.closest('li') ?? null)
  }
  const onFocus = (event: FocusEvent) => {
    if (!event.target.matches(':focus-visible')) return
    // No pointer to stand over: the picture keeps to the middle.
    if (!pointed.current && list.current) pointer.set(list.current.offsetWidth / 2)
    go(event.target.closest('li'))
  }
  const onBlur = (event: FocusEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget)) go(pointed.current)
  }

  // A window that changes width changes the height of the rows: the block stays on its own.
  useEffect(() => {
    const el = list.current
    if (!el || typeof ResizeObserver !== 'function') return
    const observer = new ResizeObserver(() => {
      const row = active.current
      if (!row) return
      above.jump(row.offsetTop - 1 + SLACK)
      below.jump(el.offsetHeight - row.offsetTop - row.offsetHeight + SLACK)
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      above.stop()
      below.stop()
    }
  }, [above, below])

  return (
    <div ref={list} className={`work-list ${className}`} onPointerOver={onPointerOver} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} onFocus={onFocus} onBlur={onBlur}>
      <m.div ref={block} aria-hidden="true" className="work-highlight" style={{ clipPath, top: -SLACK, bottom: -SLACK }} />
      <ol aria-label={label} className="border-t border-line">
        {children}
      </ol>
      <Peek list={list} row={row} pointer={pointer} />
    </div>
  )
}
