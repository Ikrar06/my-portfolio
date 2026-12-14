import { useLocale, useTranslations } from 'next-intl'
import { ComplaintGraphFigure } from '@/components/figure/complaint-graph-figure'
import { PipelineFigure } from '@/components/figure/pipeline-figure'
import { SharedCoreFigure } from '@/components/figure/shared-core-figure'
import { Section } from '@/components/landing/section'
import { WorkEntry } from '@/components/landing/work-entry'
import { WorkRow } from '@/components/landing/work-row'
import { Action } from '@/components/sheet/action'
import type { WorkEntry as Work } from '@/data/work'
import { localizedPath } from '@/lib/seo'
import type { Locale } from '@/i18n/routing'
import { WorkLead } from '@/components/landing/work-lead'

type SelectedWorkProps = {
  featured: readonly Work[]
  listed: readonly Work[]
  /** How many engineering studies there are in all, for the link to the index. */
  total: number
}

/** The figure that stands beside each featured project, by slug. All are drawn in code. */
const FIGURES: Record<string, React.ReactNode> = {
  'pokja-ai-rag-assistant': <PipelineFigure number="FIG. 01" />,
  sulo: <SharedCoreFigure number="FIG. 02" />,
  'nyc-311-data-mining': <ComplaintGraphFigure number="FIG. 03" />,
}

/** The work section: three projects shown large, then the rest as an indexed list. */
export function SelectedWork({ featured, listed, total }: SelectedWorkProps) {
  const t = useTranslations('work')
  const locale = useLocale() as Locale

  return (
    <Section id="work" title={t('title')} ground="page">
      {featured.map((work) =>
        // The project with a sheet of facts is the one the page leads with.
        work.sheet ? (
          <WorkLead key={work.slug} work={work} figure={FIGURES[work.slug] ?? null} />
        ) : (
          <WorkEntry key={work.slug} work={work} figure={FIGURES[work.slug] ?? null} />
        ),
      )}
      <ol aria-label={t('moreLabel')} className="border-t border-line">
        {listed.map((work) => (
          <WorkRow key={work.slug} work={work} />
        ))}
      </ol>
      <p className="pt-10">
        <Action href={localizedPath(locale, '/project')} variant="secondary">
          {t('allWork', { count: total })}
        </Action>
      </p>
    </Section>
  )
}
