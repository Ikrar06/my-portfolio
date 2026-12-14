'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { CellMark } from '@/components/site/cell-mark'
import { CELLS, type CellId } from '@/lib/motion/cells'
import { watchGround } from '@/lib/motion/ground-under'
import { useCells } from '@/lib/motion/use-cells'
import { LESS_MOTION } from '@/lib/motion/use-media'

/**
 * Lets the browser follow the link itself, so the address, the history and the
 * place the next Tab starts from are all as for any link; only the way there
 * is smooth, and only for this one jump.
 */
function glideThere() {
  if (window.matchMedia?.(LESS_MOTION).matches) return
  const root = document.documentElement
  root.style.scrollBehavior = 'smooth'
  setTimeout(() => root.style.removeProperty('scroll-behavior'), 0)
}

function RailLink({ cell, name, current }: { cell: CellId; name: string; current: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null)
  const [ground, setGround] = useState('page')

  useEffect(() => {
    if (ref.current) return watchGround(ref.current, setGround)
  }, [])

  return (
    <a ref={ref} href={`#${cell}`} onClick={glideThere} aria-current={current ? 'location' : undefined} data-ground={ground} data-overlay className="cell-link">
      <CellMark cell={cell} place="rail" />
      <span className="cell-name">{name}</span>
    </a>
  )
}

/**
 * The rail down the left edge of the landing page on a wide screen: one marker
 * for each section, which is also the way to it. Each marker takes the colours
 * of the block it lies over (styles/shell.css, "The rail").
 */
export function CellRail() {
  const t = useTranslations()
  const { active } = useCells()
  const names: Readonly<Record<CellId, string>> = {
    intro: t('cells.intro'),
    work: t('work.title'),
    experience: t('experience.title'),
    about: t('about.title'),
    leadership: t('leadership.title'),
    contact: t('contact.title'),
  }

  return (
    <nav aria-label={t('cells.label')} className="cell-rail">
      <ol>
        {CELLS.map((cell, index) => (
          <li key={cell}>
            <RailLink cell={cell} name={names[cell]} current={index === active} />
          </li>
        ))}
      </ol>
    </nav>
  )
}
