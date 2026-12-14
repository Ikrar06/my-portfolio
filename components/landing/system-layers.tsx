import { useTranslations } from 'next-intl'

/** From the data to the product, as the caption says it. */
const LAYERS = ['data', 'training', 'model', 'evaluation', 'serving', 'product'] as const

/**
 * The six layers of an AI system and what he builds each with: a short list
 * in two columns, read down the first and then the second.
 */
export function SystemLayers() {
  const t = useTranslations('hero')

  return (
    <div data-reveal>
      <p id="system-layers" className="font-mono text-label uppercase text-subtle">
        {t('figureCaption')}
      </p>
      <ol aria-labelledby="system-layers" className="mt-4 grid gap-x-10 gap-y-4 sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-3 lg:grid-flow-row lg:grid-cols-1 lg:grid-rows-none xl:grid-flow-col xl:grid-cols-2 xl:grid-rows-3">
        {LAYERS.map((layer) => (
          <li key={layer}>
            <span className="block text-small font-medium text-fg">{t(`layers.${layer}.name`)}</span>
            <span className="block text-small text-muted">{t(`layers.${layer}.detail`)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
