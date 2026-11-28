import { useLocale, useTranslations } from 'next-intl'
import { DitherFigure } from '@/components/figure/dither-figure'
import { PipelineFigure } from '@/components/figure/pipeline-figure'
import { WorkEntry } from '@/components/landing/work-entry'
import { WorkRow } from '@/components/landing/work-row'
import { Action } from '@/components/sheet/action'
import type { WorkEntry as Work } from '@/data/work'
import { localizedPath } from '@/lib/seo'
import type { Locale } from '@/i18n/routing'

type SelectedWorkProps = {
  featured: readonly Work[]
  listed: readonly Work[]
}

const DITHER_SIZE = '[--dither-unit:1px] sm:[--dither-unit:2px]'

/** The work section: three projects shown large, then the rest as an indexed list. */
export function SelectedWork({ featured, listed }: SelectedWorkProps) {
  const t = useTranslations('work')
  const locale = useLocale() as Locale

  /** The figure that stands beside each featured project, by slug. */
  const figures: Record<string, React.ReactNode> = {
    'pokja-ai-rag-assistant': <PipelineFigure number="FIG. 01" />,
    sulo: (
      <DitherFigure
        name="sulo"
        alt={t('figures.sulo.alt')}
        number="FIG. 02"
        caption={t('figures.sulo.caption')}
        className={DITHER_SIZE}
      />
    ),
    'nyc-311-data-mining': (
      <DitherFigure
        name="nyc-311"
        alt={t('figures.nyc.alt')}
        number="FIG. 03"
        caption={t('figures.nyc.caption')}
        className={DITHER_SIZE}
      />
    ),
  }

  return (
    <section id="work" aria-labelledby="work-title" className="mx-auto max-w-[80rem] scroll-mt-6 px-6 pt-20 md:px-10 md:pt-28">
      <h2 id="work-title" className="pb-8 text-title">
        {t('title')}
      </h2>
      {featured.map((work) => (
        <WorkEntry key={work.slug} work={work} figure={figures[work.slug] ?? null} />
      ))}
      <ol aria-label={t('moreLabel')} className="border-t border-line">
        {listed.map((work) => (
          <WorkRow key={work.slug} work={work} />
        ))}
      </ol>
      <p className="py-10">
        <Action href={localizedPath(locale, '/project')} variant="secondary">
          {t('allWork')}
        </Action>
      </p>
    </section>
  )
}
