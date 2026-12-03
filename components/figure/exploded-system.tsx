import type { CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { DotPattern } from '@/components/figure/dot-pattern'
import { ExplodedLean } from '@/components/figure/exploded-lean'
import { RampPattern } from '@/components/figure/ramp-pattern'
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
 * While it is open the plates and their names shift with the pointer by their
 * depth in the stack (exploded-lean.tsx).
 */

const LAYERS = ['product', 'serving', 'evaluation', 'model', 'training', 'data'] as const
type Layer = (typeof LAYERS)[number]

/**
 * Each plate's top face is lit from behind: dense accent at its far edge
 * falling off towards the near one, and the whole stack grows denser from the
 * product on top to the data at the bottom, where the weight of the work is.
 * One hue only; the model is the one solid plate.
 */
const TONE: Record<Exclude<Layer, 'model'>, { from: number; to: number }> = {
  product: { from: 0.5, to: 0.03 },
  serving: { from: 0.6, to: 0.05 },
  evaluation: { from: 0.7, to: 0.07 },
  training: { from: 0.82, to: 0.1 },
  data: { from: 0.92, to: 0.14 },
}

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
/** How far a plate is above the middle of the stack, which sets how far it shifts with the pointer. */
const depth = (index: number) => MIDDLE - index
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
      style={{ '--rest': restOffset(index), '--depth': depth(index), '--plot': String(arrival(index)) } as CSSProperties}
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
      <ExplodedLean label={t('figureLabel')}>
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
            {LAYERS.map((layer, index) =>
              layer === 'model' ? null : (
                <RampPattern
                  key={layer}
                  id={`exploded-${layer}`}
                  y={centreY(index) - PLATE.halfHeight}
                  height={PLATE.halfHeight * 2}
                  from={TONE[layer].from}
                  to={TONE[layer].to}
                />
              ),
            )}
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
                style={{ '--y': centreY(index), '--lead': WIDTH - edge + LABEL_GAP, '--depth': depth(index) } as CSSProperties}
              >
                <span className={`layer-name text-small font-medium leading-tight ${isModel ? 'text-accent-ink' : 'text-fg'}`}>
                  {t(`layers.${layer}.name`)}
                </span>
                <span className="layer-detail font-mono text-data text-muted">{t(`layers.${layer}.detail`)}</span>
              </li>
            )
          })}
        </ol>
      </ExplodedLean>
      <figcaption className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1" {...plot(8)}>
        <span className="font-pixel text-figure text-fg">FIG. 00</span>
        <span className="font-mono text-data text-muted">{t('figureCaption')}</span>
        <span className="exploded-hint font-mono text-data text-subtle">{t('figureHint')}</span>
      </figcaption>
    </figure>
  )
}
