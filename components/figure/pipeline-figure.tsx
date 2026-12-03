import type { CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { FigureFrame, step } from '@/components/figure/figure-frame'

/** Beats between one layer and the next: the wire reaches a layer, then its mark lights. */
const BEATS_PER_LAYER = 2
/** The wire runs through the centres of the marks, which are 8px wide and 1rem from the edge. */
const WIRE = 'pipeline-wire absolute right-[calc(1rem+3.5px)] w-px bg-subtle'
/** Every cell is a slab with its own rule; at rest each overlaps the one above by its rule, so the column reads as one. */
const SLAB = 'pipeline-slab -mt-px border border-line px-4 py-3'
/** The slab's place in the stack, from the question (0) down to the answer, which opening spreads apart. */
const slab = (n: number) => ({ 'data-slab': n, style: { '--n': n } as CSSProperties })

type PipelineFigureProps = {
  /** Figure number, for example "FIG. 01". */
  number: string
}

/**
 * The six safety and routing layers of the academic assistant, drawn as a
 * column of ruled cells between a question and its answer. A request passes
 * down through them: a wire is laid from layer to layer and each layer's mark
 * lights as the wire reaches it, ending on the orange mark of the answer. It stands where a screenshot
 * would: the system is internal and has none to show. Pointed at, the column
 * comes apart into its slabs like figure zero, and leans with the pointer.
 */
export function PipelineFigure({ number }: PipelineFigureProps) {
  const t = useTranslations('work.figures.pipeline')
  const layers = t.raw('steps') as string[]

  return (
    <FigureFrame number={number} caption={t('caption')} className="pipeline-figure">
      <div data-resolve className="pt-px">
        <p {...slab(0)} className={`${SLAB} font-mono text-data text-muted`}>
          {t('question')}
        </p>
        <ol aria-label={t('label')}>
          {layers.map((layer, index) => (
            <li key={layer} {...slab(index + 1)} className={`${SLAB} relative flex items-baseline gap-4`}>
              <span className="w-4 font-pixel text-figure text-subtle">{index + 1}</span>
              <span className="text-small text-fg">{layer}</span>
              <span
                {...step(index * BEATS_PER_LAYER, 'fall', 150)}
                aria-hidden="true"
                data-joined={index === 0 ? undefined : ''}
                className={`${WIRE} bottom-0 ${index === 0 ? 'top-1/2' : 'top-0'}`}
              />
              <span {...step(index * BEATS_PER_LAYER + 1, 'mark')} aria-hidden="true" className="absolute right-4 top-1/2 size-2 -translate-y-1/2 bg-fg" />
            </li>
          ))}
        </ol>
        <p {...slab(layers.length + 1)} className={`${SLAB} relative font-mono text-data text-muted`}>
          {t('answer')}
          <span {...step(layers.length * BEATS_PER_LAYER, 'fall', 150)} aria-hidden="true" data-joined="" className={`${WIRE} bottom-1/2 top-0`} />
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
