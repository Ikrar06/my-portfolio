import { useTranslations } from 'next-intl'
import type { WorkEntry as Work } from '@/data/work'
import { Link } from '@/i18n/navigation'

type WorkEntryProps = {
  work: Work
  /** The entry's figure, drawn in code. */
  figure: React.ReactNode
}

/**
 * One featured project: its figure beside its name, what kind of work it is,
 * a short description, its strongest fact and the way in. Hovering or
 * focusing anywhere in the entry plays its figure's sequence.
 */
export function WorkEntry({ work, figure }: WorkEntryProps) {
  const t = useTranslations('work')

  return (
    <article data-figure-scope className="grid gap-x-10 gap-y-6 border-t border-line py-10 lg:grid-cols-12 lg:py-14">
      <div className="lg:col-span-7">{figure}</div>
      <div className="flex flex-col lg:col-span-5">
        <h3 data-reveal className="text-title text-balance">
          <Link href={work.href} className="hover:text-accent-ink">
            {work.name}
          </Link>
        </h3>
        <p data-reveal className="mt-3 font-mono text-data text-muted">
          {work.kind} <span aria-hidden="true">·</span> {work.year}
        </p>
        {work.blurb ? <p data-reveal className="mt-6 max-w-[52ch] text-muted text-pretty">{work.blurb}</p> : null}
        <p data-reveal className="mt-4 max-w-[52ch] text-fg text-pretty">{work.fact}</p>
        <p data-reveal className="mt-6">
          <Link
            href={work.href}
            aria-label={`${t('readCaseStudy')}: ${work.name}`}
            className="inline-flex min-h-11 items-center gap-2 underline decoration-line underline-offset-[0.3em] hover:decoration-fg"
          >
            {t('readCaseStudy')}
            <Arrow />
          </Link>
        </p>
      </div>
    </article>
  )
}

/** A right-pointing arrow drawn on a pixel grid, to match the mark and the wordmark. */
export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges" className={`arrow-step size-3 shrink-0 fill-current ${className}`}>
      <path d="M0 5h8V3h1v1h1v1h1v2h-1v1H9v1H8V7H0z" />
    </svg>
  )
}

/** The same arrow pointing back, for the way out of a page. It does not step: it leads away, not in. */
export function BackArrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges" className={`size-3 shrink-0 -scale-x-100 fill-current ${className}`}>
      <path d="M0 5h8V3h1v1h1v1h1v2h-1v1H9v1H8V7H0z" />
    </svg>
  )
}
