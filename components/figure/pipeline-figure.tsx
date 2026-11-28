import { useTranslations } from 'next-intl'
import { FigureFrame, step } from '@/components/figure/figure-frame'

type PipelineFigureProps = {
  /** Figure number, for example "FIG. 01". */
  number: string
}

/**
 * The six safety and routing layers of the academic assistant, drawn as a
 * column of ruled cells between a question and its answer. On hover a request
 * passes down through them, one layer per step. It stands where a screenshot
 * would: the system is internal and has none to show.
 */
export function PipelineFigure({ number }: PipelineFigureProps) {
  const t = useTranslations('work.figures.pipeline')
  const layers = t.raw('steps') as string[]

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <div className="max-w-[36rem] border border-line">
        <p className="border-b border-line px-4 py-3 font-mono text-data text-muted">{t('question')}</p>
        <ol aria-label={t('label')}>
          {layers.map((layer, index) => (
            <li key={layer} className="relative flex items-baseline gap-4 border-b border-line px-4 py-3">
              <span className="w-4 font-pixel text-figure text-subtle">{index + 1}</span>
              <span className="text-[0.9375rem] text-fg">{layer}</span>
              <span {...step(index + 1)} aria-hidden="true" className="absolute right-4 top-1/2 size-2 -translate-y-1/2 bg-fg" />
            </li>
          ))}
        </ol>
        <p className="relative px-4 py-3 font-mono text-data text-muted">
          {t('answer')}
          <span
            {...step(layers.length + 1)}
            aria-hidden="true"
            className="absolute right-4 top-1/2 size-2 -translate-y-1/2 bg-accent"
          />
        </p>
      </div>
    </FigureFrame>
  )
}
