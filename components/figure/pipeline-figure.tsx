import { useTranslations } from 'next-intl'
import { FigureFrame, step } from '@/components/figure/figure-frame'

/** Beats between one layer and the next: the wire reaches a layer, then its mark lights. */
const BEATS_PER_LAYER = 2
/** The wire runs through the centres of the marks, which are 8px wide and 1rem from the edge. */
const WIRE = 'absolute right-[calc(1rem+3.5px)] w-px bg-subtle'

type PipelineFigureProps = {
  /** Figure number, for example "FIG. 01". */
  number: string
}

/**
 * The six safety and routing layers of the academic assistant, drawn as a
 * column of ruled cells between a question and its answer. A request passes
 * down through them: a wire is laid from layer to layer and each layer's mark
 * lights as the wire reaches it, ending on the blue mark of the answer. It stands where a screenshot
 * would: the system is internal and has none to show.
 */
export function PipelineFigure({ number }: PipelineFigureProps) {
  const t = useTranslations('work.figures.pipeline')
  const layers = t.raw('steps') as string[]

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <div data-resolve className="border border-line">
        <p className="border-b border-line px-4 py-3 font-mono text-data text-muted">{t('question')}</p>
        <ol aria-label={t('label')}>
          {layers.map((layer, index) => (
            <li key={layer} className="relative flex items-baseline gap-4 border-b border-line px-4 py-3">
              <span className="w-4 font-pixel text-figure text-subtle">{index + 1}</span>
              <span className="text-small text-fg">{layer}</span>
              <span {...step(index * BEATS_PER_LAYER, 'fall', 150)} aria-hidden="true" className={`${WIRE} bottom-0 ${index === 0 ? 'top-1/2' : 'top-0'}`} />
              <span {...step(index * BEATS_PER_LAYER + 1, 'mark')} aria-hidden="true" className="absolute right-4 top-1/2 size-2 -translate-y-1/2 bg-fg" />
            </li>
          ))}
        </ol>
        <p className="relative px-4 py-3 font-mono text-data text-muted">
          {t('answer')}
          <span {...step(layers.length * BEATS_PER_LAYER, 'fall', 150)} aria-hidden="true" className={`${WIRE} bottom-1/2 top-0`} />
          <span
            {...step(layers.length * BEATS_PER_LAYER + 1, 'mark')}
            aria-hidden="true"
            className="absolute right-4 top-1/2 size-2 -translate-y-1/2 bg-accent"
          />
        </p>
      </div>
    </FigureFrame>
  )
}
