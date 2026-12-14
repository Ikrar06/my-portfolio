'use client'

import { Link, usePathname } from '@/i18n/navigation'
import { CELLS, type CellId } from '@/lib/motion/cells'
import { useActiveCell } from '@/lib/motion/use-active-cell'

export const NAV_SECTIONS = ['work', 'about', 'contact'] as const
export type NavSection = (typeof NAV_SECTIONS)[number]

/** The header entry each section of the landing page is read under; the first one belongs to none. */
const OWNER: Readonly<Record<CellId, NavSection | null>> = {
  intro: null,
  work: 'work',
  experience: 'work',
  about: 'about',
  leadership: 'about',
  contact: 'contact',
}

/** The entry a page other than the landing page belongs under, if any. */
const ownerOfPath = (pathname: string): NavSection | null => (pathname.startsWith('/project') ? 'work' : null)

const LINK =
  'relative inline-flex min-h-11 min-w-11 items-center px-2 hover:text-fg aria-[current]:text-fg sm:min-h-14 sm:px-4 ' +
  // The mark of the current entry: the site's orange square, in the link's own padding so showing it moves nothing.
  "before:absolute before:left-0.5 before:top-1/2 before:size-1 before:-translate-y-1/2 before:bg-accent before:opacity-0 before:content-[''] aria-[current]:before:opacity-100 sm:before:left-1.5 sm:before:size-1.5"

/**
 * The three entries of the header. On the landing page the one whose section
 * is being read is marked; on a case study, Work is. Without JavaScript they
 * are plain links.
 */
export function NavSections({ labels }: { labels: Readonly<Record<NavSection, string>> }) {
  const pathname = usePathname()
  const active = useActiveCell()
  const inView = pathname === '/' ? OWNER[CELLS[active]] : null
  const owner = ownerOfPath(pathname)

  return (
    <ul className="nav-sections order-last flex items-center text-small text-muted max-sm:-ml-2 sm:order-none sm:gap-1">
      {NAV_SECTIONS.map((section) => (
        <li key={section}>
          <Link href={`/#${section}`} aria-current={inView === section ? 'location' : owner === section ? 'true' : undefined} className={LINK}>
            {labels[section]}
          </Link>
        </li>
      ))}
    </ul>
  )
}
