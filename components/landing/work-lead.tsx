import { useTranslations } from 'next-intl'
import { Arrow } from '@/components/landing/work-entry'
import { actionClass } from '@/components/sheet/action'
import { Frame } from '@/components/sheet/frame'
import { OutLink } from '@/components/sheet/out-link'
import type { WorkEntry as Work } from '@/data/work'
import { Link } from '@/i18n/navigation'

type WorkLeadProps = {
  work: Work
  /** The entry's figure, drawn in code. */
  figure: React.ReactNode
}

/**
 * The project the page leads with, set apart from the other featured work: a
 * framed sheet of its own, like the hero's, with its name at display size, its
 * figure beside it, its facts in ruled cells along the foot, and the way in as
 * the primary action. Hovering or focusing anywhere in it draws its figure.
 * When it first comes into view an accent square traces its frame once, like
 * a plotter's head, and stays on the top left corner to mark the lead.
 */
export function WorkLead({ work, figure }: WorkLeadProps) {
  const t = useTranslations('work')

  return (
    <article data-figure-scope data-lead className="border-t border-line py-10 lg:py-14">
      <Frame>
        {/* The plotter's head: it runs once round the frame as the sheet arrives and rests on its first corner. */}
        <span aria-hidden="true" className="plot-head" />
        <div className="grid items-center gap-x-10 gap-y-8 px-5 py-8 md:px-8 lg:grid-cols-12 lg:px-10 lg:py-12">
          <div className="flex flex-col lg:col-span-6">
            <h3 data-reveal className="text-title text-balance lg:text-display">
              <Link href={work.href} className="hover:text-accent-ink">
                {work.name}
              </Link>
            </h3>
            <p data-reveal className="mt-4 font-mono text-data text-muted">
              {work.kind} <span aria-hidden="true">·</span> {work.year}
            </p>
            {work.blurb ? <p data-reveal className="mt-6 max-w-[52ch] text-lead text-muted text-pretty">{work.blurb}</p> : null}
            <p data-reveal className="mt-4 max-w-[52ch] text-fg text-pretty">{work.fact}</p>
            <p data-reveal className="mt-8">
              <Link href={work.href} data-variant="primary" className={`group ${actionClass('primary')}`}>
                {t('readCaseStudy')}
                <span className="sr-only">: {work.name}</span>
                <Arrow />
              </Link>
            </p>
          </div>
          <div className="lg:col-span-6">{figure}</div>
        </div>
        {work.sheet && work.sheet.length > 0 ? (
          <div role="group" aria-label={t('leadFacts')} className="overflow-hidden border-t border-line">
            <dl className="-ml-px -mt-px flex flex-wrap">
              {work.sheet.map((cell) => (
                <div key={cell.id} data-fact={cell.id} data-reveal className="study-fact border-l border-t border-line px-4 py-4 md:px-5">
                  <dt className="font-mono text-label uppercase text-subtle">{cell.label}</dt>
                  <dd className="mt-1.5 text-small leading-snug text-fg text-pretty">
                    {cell.href ? <OutLink href={cell.href}>{cell.value}</OutLink> : cell.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </Frame>
    </article>
  )
}
