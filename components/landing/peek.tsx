'use client'

import { animate, m, useMotionValue, useMotionValueEvent, type MotionValue } from 'motion/react'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { PeekScene } from '@/components/landing/peek-scene'
import { isBehind, PEEK, placePeek } from '@/components/landing/peek-place'
import { Morph } from '@/components/motion/morph'
import { useCalm } from '@/lib/motion/calm'
import { spring } from '@/lib/motion/tokens'
import { useMedia } from '@/lib/motion/use-media'

/** A pointer that can rest on a row, and room for the rows to be single lines. */
const ROOM = '(hover: hover) and (pointer: fine) and (min-width: 64rem)'
/** Milliseconds: a rest on the first row before the picture comes, on the next before it changes, and until it is gone (styles/work.css). */
const REST = { first: 140, next: 70, gone: 160 } as const

type Subject = { slug: string; ground: string; name: string }
/** `under`: it hangs under its row instead of standing on it. */
type Shown = { subject: Subject | null; open: boolean; under: boolean }
const NOTHING: Shown = { subject: null, open: false, under: false }

const subjectOf = (row: HTMLElement | null): Subject | null => {
  const { slug, peek: ground, name } = row?.dataset ?? {}
  return slug && ground && name ? { slug, ground, name } : null
}

const bandOf = (row: HTMLElement) => ({ top: row.offsetTop, height: row.offsetHeight })

/** Where the picture of `row` goes now, with the pointer at `pointer` across the list. */
function placeOn(list: HTMLElement | null, row: HTMLElement, pointer: number) {
  const sentence = row.querySelector<HTMLElement>('.work-row-fact')
  if (!list || !sentence) return null
  const header = document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 0
  return placePeek({ list: list.getBoundingClientRect(), row: bandOf(row), column: { left: sentence.offsetLeft, width: sentence.offsetWidth }, pointer, header })
}

/** The rows the picture stands in front of keep their sentence back while it is there; at `null` they all have it again. */
function clear(list: HTMLElement | null, y: number | null) {
  for (const row of list?.querySelectorAll('li') ?? []) row.toggleAttribute('data-behind', y !== null && isBehind(bandOf(row), y))
}

type PeekProps = {
  list: RefObject<HTMLElement | null>
  /** The row that is pointed at or focused. */
  row: HTMLElement | null
  /** Where the pointer is across the list. */
  pointer: MotionValue<number>
}

/**
 * A look at a project from its row in the list: the scene its study opens
 * with, small, standing on the row in the column of the sentences. It goes from row to row with the list's
 * highlight and across with the pointer, and opened, it grows into the card at
 * the head of the study. It shows nothing the row does not say, so it is only
 * for a pointer or a keyboard on a wide screen; Escape puts it away.
 */
export function Peek({ list, row, pointer }: PeekProps) {
  const room = useMedia(ROOM)
  const calm = useCalm()
  const [{ subject, open, under }, setShown] = useState<Shown>(NOTHING)
  const isOpen = useRef(false)
  const side = useRef(false)
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  const show = useCallback((next: Shown) => {
    isOpen.current = next.open
    setShown(next)
  }, [])

  useEffect(() => {
    const next = room ? subjectOf(row) : null
    const place = row && next ? placeOn(list.current, row, pointer.get()) : null
    if (!next || !place) {
      const gone = setTimeout(() => show(NOTHING), REST.gone)
      return () => clearTimeout(gone)
    }
    const { under } = place
    const draw = (open: boolean) => show({ subject: next, open, under })
    const jump = () => {
      x.jump(place.x)
      y.jump(place.y)
    }

    // Already there, on the same side of its row: it slides along and changes on the way.
    if (isOpen.current && side.current === under) {
      if (calm) jump()
      else {
        animate(x, place.x, spring.ui)
        animate(y, place.y, spring.ui)
      }
      const changes = setTimeout(() => draw(true), REST.next)
      return () => clearTimeout(changes)
    }

    // Else it comes in at its place, and on the other side of the rows only once it is gone from this one.
    const away = isOpen.current ? REST.gone : 0
    const timers = [
      setTimeout(() => setShown((now) => ({ ...now, open: false })), 0),
      // Drawn but not yet seen, so its scene is fetched by the time it comes.
      setTimeout(() => {
        jump()
        side.current = under
        draw(false)
      }, away),
      setTimeout(() => draw(true), away + REST.first),
    ]
    return () => timers.forEach(clearTimeout)
  }, [room, row, calm, list, pointer, show, x, y])

  // Only what is really seen keeps the sentences behind it back.
  const seen = open && row !== null
  useEffect(() => {
    const box = list.current
    const place = seen && row ? placeOn(box, row, pointer.get()) : null
    clear(box, place?.y ?? null)
    return () => clear(box, null)
  }, [seen, row, list, pointer])

  useMotionValueEvent(pointer, 'change', () => {
    const place = row && room ? placeOn(list.current, row, pointer.get()) : null
    if (!place) return
    if (isOpen.current && !calm) animate(x, place.x, spring.ui)
    else x.jump(place.x)
  })

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') show({ subject, open: false, under })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, subject, under, show])

  useEffect(
    () => () => {
      x.stop()
      y.stop()
    },
    [x, y],
  )

  if (!room || !subject) return null
  const card = (
    <div className="peek-card" data-ground={subject.ground}>
      <div key={subject.slug} className="peek-scene">
        <PeekScene slug={subject.slug} name={subject.name} />
      </div>
    </div>
  )
  return (
    <m.div aria-hidden="true" className="peek" data-on={seen ? '' : undefined} data-under={under ? '' : undefined} style={{ x, y, width: PEEK.w, height: PEEK.h }}>
      <Morph part="card" slug={subject.slug}>
        {card}
      </Morph>
    </m.div>
  )
}
