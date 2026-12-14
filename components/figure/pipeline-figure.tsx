import { useTranslations } from 'next-intl'
import { FigureFrame } from '@/components/figure/figure-frame'

const BAR = 'flex min-h-11 gap-4 rounded-button py-2.5 pl-4 pr-14'
/** The two ends of the route stand out from the layers between them. */
const END = `${BAR} relative items-center bg-fg font-mono text-data text-bg`

type PipelineFigureProps = {
  /** Figure number, for example "FIG. 01". */
  number: string
}

/**
 * The six safety and routing layers of the academic assistant, as round bars
 * between a question and its answer. One route runs through all of them; when
 * the figure comes into view its dot travels it once, from the question to
 * the answer, and stays there (styles/work.css, "FIG. 01"). It stands where a
 * screenshot would: the system is internal and has none to show.
 */
export function PipelineFigure({ number }: PipelineFigureProps) {
  const t = useTranslations('work.figures.pipeline')
  const layers = t.raw('steps') as string[]

  return (
    <FigureFrame number={number} caption={t('caption')} opens={false}>
      <div className="relative grid gap-2">
        <p className={END}>{t('question')}</p>
        <ol aria-label={t('label')} className="grid gap-2">
          {layers.map((layer, index) => (
            <li key={layer} className={`${BAR} pipeline-layer items-baseline`}>
              <span className="w-3 font-mono text-data">{index + 1}</span>
              <span className="text-small">{layer}</span>
            </li>
          ))}
        </ol>
        <p className={END}>{t('answer')}</p>
        <div aria-hidden="true" className="pipeline-route">
          <span data-run data-accent className="pipeline-run" />
        </div>
      </div>
    </FigureFrame>
  )
}
