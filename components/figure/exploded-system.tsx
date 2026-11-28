import type { CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { DotPattern } from '@/components/figure/dot-pattern'
import { plot } from '@/components/sheet/plot'

/**
 * Figure zero: an AI system drawn as a stack of plates, from the data at the
 * bottom to the product on top. At rest it is one
 * closed block; on hover or keyboard focus the plates come apart and each layer
 * is named, with the model as the accent-coloured plate at the centre.
 *
 * The drawing is plain SVG at one screen pixel per unit with crisp edges, so
 * its diagonals and dot fills are aliased like a bitmap. Opening and closing
 * is CSS only (styles/globals.css); on a touch screen it is simply shown open.
 */

const LAYERS = ['product', 'serving', 'evaluation', 'model', 'training', 'data'] as const
type Layer = (typeof LAYERS)[number]

/** Dots inked out of 16 on each plate's top face: lighter on top, denser below. */
const DENSITY: Record<Layer, number> = { product: 2, serving: 4, evaluation: 6, model: 0, training: 9, data: 12 }

const WIDTH = 320
const HEIGHT = 500
const CENTRE_X = 160
/** Half the width and half the height of a plate's top face, and its thickness. */
const PLATE = { halfWidth: 150, halfHeight: 62, thickness: 12 }
const MODEL_PLATE = { halfWidth: 74, halfHeight: 31, thickness: 12 }
/** Vertical distance between plates when the figure is open, and when closed. */
const OPEN_STEP = 72
const CLOSED_STEP = 14
const MIDDLE = (LAYERS.length - 1) / 2
const LABEL_GAP = 20

const centreY = (index: number) => PLATE.halfHeight + index * OPEN_STEP
/** How far a plate sits from its open position while the figure is closed. */
const restOffset = (index: number) => (MIDDLE - index) * (OPEN_STEP - CLOSED_STEP)
/** The beat on which a plate arrives when the page opens: the stack is built from the data up. */
const arrival = (index: number) => 2 + (LAYERS.length - 1 - index)
const points = (pairs: ReadonlyArray<readonly [number, number]>) => pairs.map(([x, y]) => `${x},${y}`).join(' ')

function Plate({ layer, index }: { layer: Layer; index: number }) {
  const isModel = layer === 'model'
  const { halfWidth: w, halfHeight: h, thickness: t } = isModel ? MODEL_PLATE : PLATE
  const y = centreY(index)
  const top = points([[CENTRE_X, y - h], [CENTRE_X + w, y], [CENTRE_X, y + h], [CENTRE_X - w, y]])
  const left = points([[CENTRE_X - w, y], [CENTRE_X, y + h], [CENTRE_X, y + h + t], [CENTRE_X - w, y + t]])
  const right = points([[CENTRE_X, y + h], [CENTRE_X + w, y], [CENTRE_X + w, y + t], [CENTRE_X, y + h + t]])

  return (
    <g
      data-plate={layer}
      data-plot={arrival(index)}
      style={{ '--rest': restOffset(index), '--plot': String(arrival(index)) } as CSSProperties}
      className="stroke-fg"
      strokeWidth={1}
    >
      <polygon points={left} className={isModel ? 'fill-accent' : 'fill-fg'} />
      <polygon points={right} className={isModel ? 'fill-accent' : 'fill-bg'} />
      {isModel ? null : <polygon points={right} fill="url(#exploded-side)" />}
      <polygon points={top} className={isModel ? 'fill-accent' : 'fill-bg'} />
      {isModel ? null : <polygon points={top} fill={`url(#exploded-${layer})`} />}
    </g>
  )
}

export function ExplodedSystem() {
  const t = useTranslations('hero')

  return (
    <figure className="exploded-figure">
      <div className="exploded" role="group" tabIndex={0} aria-label={t('figureLabel')}>
        <svg
          data-plates
          aria-hidden="true"
          width={WIDTH}
          height={HEIGHT}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          shapeRendering="crispEdges"
          className="shrink-0"
        >
          <defs>
            {LAYERS.filter((layer) => layer !== 'model').map((layer) => (
              <DotPattern key={layer} id={`exploded-${layer}`} density={DENSITY[layer]} />
            ))}
            <DotPattern id="exploded-side" density={10} />
          </defs>
          {[...LAYERS].reverse().map((layer) => (
            <Plate key={layer} layer={layer} index={LAYERS.indexOf(layer)} />
          ))}
        </svg>
        <ol aria-label={t('layersLabel')} className="exploded-labels" style={{ '--figure-height': HEIGHT } as CSSProperties}>
          {LAYERS.map((layer, index) => {
            const isModel = layer === 'model'
            const edge = CENTRE_X + (isModel ? MODEL_PLATE : PLATE).halfWidth
            return (
              <li
                key={layer}
                data-layer-label={layer}
                style={{ '--y': centreY(index), '--lead': WIDTH - edge + LABEL_GAP } as CSSProperties}
              >
                <span className={`layer-name text-[0.9375rem] font-medium leading-tight ${isModel ? 'text-accent-ink' : 'text-fg'}`}>
                  {t(`layers.${layer}.name`)}
                </span>
                <span className="layer-detail font-mono text-data text-muted">{t(`layers.${layer}.detail`)}</span>
              </li>
            )
          })}
        </ol>
      </div>
      <figcaption className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1" {...plot(8)}>
        <span className="font-pixel text-figure text-fg">FIG. 00</span>
        <span className="font-mono text-data text-muted">{t('figureCaption')}</span>
        <span className="exploded-hint font-mono text-data text-subtle">{t('figureHint')}</span>
      </figcaption>
    </figure>
  )
}
