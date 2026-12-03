'use client'

import { useEffect, useState } from 'react'
import { Link, usePathname } from '@/i18n/navigation'

export const NAV_SECTIONS = ['work', 'about', 'contact'] as const
export type NavSection = (typeof NAV_SECTIONS)[number]

/** Every section of the landing page, and the header entry it is read under. */
const OWNER: Readonly<Record<string, NavSection>> = { work: 'work', experience: 'work', about: 'about', leadership: 'about', contact: 'contact' }

/** A section is being read while it crosses a line two fifths of the way down the window. */
const READING_LINE = '-40% 0px -60% 0px'

/** The entry a page other than the landing page belongs under, if any. */
const ownerOfPath = (pathname: string): NavSection | null => (pathname.startsWith('/project') ? 'work' : null)

/** Which landing section is on the reading line, or null above the first of them. */
function useSectionInView(enabled: boolean): NavSection | null {
  const [current, setCurrent] = useState<NavSection | null>(null)

  useEffect(() => {
    if (!enabled || typeof IntersectionObserver === 'undefined') return
    const crossing = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target.id)
          else crossing.delete(entry.target.id)
        }
        // Sections do not overlap, so at most one crosses the line; between two of them the last one read stays marked.
        const id = Object.keys(OWNER).find((candidate) => crossing.has(candidate))
        if (id) setCurrent(OWNER[id])
        else if (window.scrollY < window.innerHeight * 0.4) setCurrent(null)
      },
      { rootMargin: READING_LINE },
    )
    for (const id of Object.keys(OWNER)) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [enabled])

  return enabled ? current : null
}

const LINK =
  'relative inline-flex min-h-11 min-w-11 items-center px-3 hover:text-fg aria-[current]:text-fg sm:min-h-14 sm:px-4 ' +
  // The mark of the current entry: the site's orange square, in the link's own padding so showing it moves nothing.
  "before:absolute before:left-0.5 before:top-1/2 before:size-1.5 before:-translate-y-1/2 before:bg-accent before:opacity-0 before:content-[''] aria-[current]:before:opacity-100 sm:before:left-1.5"

/**
 * The three entries of the header. On the landing page the one whose section
 * is being read is marked; on a case study, Work is. Without JavaScript they
 * are plain links.
 */
export function NavSections({ labels }: { labels: Readonly<Record<NavSection, string>> }) {
  const pathname = usePathname()
  const onLanding = pathname === '/'
  const inView = useSectionInView(onLanding)
  const owner = ownerOfPath(pathname)

  return (
    <ul className="order-last flex w-full items-center gap-1 border-t border-line text-small text-muted sm:order-none sm:w-auto sm:border-t-0">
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
