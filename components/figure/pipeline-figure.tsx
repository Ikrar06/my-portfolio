import { useTranslations } from 'next-intl'

type PipelineFigureProps = {
  /** Figure number, for example "FIG. 01". */
  number: string
}

/**
 * The six safety and routing layers of the academic assistant, drawn as a
 * column of ruled cells between a question and its answer. It stands where a
 * screenshot would: the system is internal and has none to show.
 */
export function PipelineFigure({ number }: PipelineFigureProps) {
  const t = useTranslations('work.figures.pipeline')
  const steps = t.raw('steps') as string[]

  return (
    <figure className="pipeline-figure">
      <div className="border border-line">
        <p className="border-b border-line px-4 py-3 font-mono text-data text-muted">{t('question')}</p>
        <ol aria-label={t('label')} className="pipeline-steps">
          {steps.map((step, index) => (
            <li key={step} className="flex items-baseline gap-4 border-b border-line px-4 py-3">
              <span className="w-4 font-pixel text-figure text-subtle">{index + 1}</span>
              <span className="text-[0.9375rem] text-fg">{step}</span>
            </li>
          ))}
        </ol>
        <p className="px-4 py-3 font-mono text-data text-accent-ink">{t('answer')}</p>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-pixel text-figure text-fg">{number}</span>
        <span className="font-mono text-data text-muted">{t('caption')}</span>
      </figcaption>
    </figure>
  )
}
