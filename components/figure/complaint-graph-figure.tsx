import { useTranslations } from 'next-intl'
import { FigureFrame, step } from '@/components/figure/figure-frame'

/**
 * The six complaint types the NYC 311 study found travelling together, as the
 * dataset names them. The names are data, so they are not translated.
 */
export const COMPLAINTS = [
  'Heat/Hot Water',
  'Unsanitary Condition',
  'Plumbing',
  'Paint/Plaster',
  'Water Leak',
  'Door/Window',
] as const

/** The pair with the highest lift in the study (12.4). */
const STRONGEST: readonly [number, number] = [3, 5]

const WIDTH = 576
const HEIGHT = 320
const CENTRE = { x: 288, y: 160 }
const RADIUS = { x: 132, y: 108 }
const NODE = 8

/** Nodes on a hexagon, the first at the top, going clockwise. */
const NODES = COMPLAINTS.map((name, index) => {
  const angle = (-90 + index * 60) * (Math.PI / 180)
  return { name, x: Math.round(CENTRE.x + RADIUS.x * Math.cos(angle)), y: Math.round(CENTRE.y + RADIUS.y * Math.sin(angle)) }
})

/** Every pair once, in the order the links are drawn. */
const LINKS = NODES.flatMap((from, a) => NODES.slice(a + 1).map((to, offset) => ({ a, b: a + 1 + offset, from, to })))

const isStrongest = (a: number, b: number) => a === STRONGEST[0] && b === STRONGEST[1]

function labelPosition(index: number, node: { x: number; y: number }) {
  if (index === 0) return { x: node.x, y: node.y - 14, anchor: 'middle' as const }
  if (index === 3) return { x: node.x, y: node.y + 24, anchor: 'middle' as const }
  const right = node.x > CENTRE.x
  return { x: node.x + (right ? 14 : -14), y: node.y + 4, anchor: right ? ('start' as const) : ('end' as const) }
}

/**
 * The finding of the NYC 311 study as a drawing: six complaint types, every
 * pair of them linked. On hover the links are drawn node by node, and the
 * strongest pair is marked last with its lift.
 */
export function ComplaintGraphFigure({ number }: { number: string }) {
  const t = useTranslations('work.figures.nyc')
  const [strongFrom, strongTo] = [NODES[STRONGEST[0]], NODES[STRONGEST[1]]]
  const lastStep = NODES.length

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <svg
        role="img"
        aria-label={t('alt')}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full max-w-[36rem] border border-line"
      >
        {LINKS.filter(({ a, b }) => !isStrongest(a, b)).map(({ a, b, from, to }) => (
          <line
            key={`${a}-${b}`}
            data-link="pair"
            data-pair={`${from.name}|${to.name}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            className="stroke-subtle"
            strokeWidth={1}
            {...step(a + 1)}
          />
        ))}
        <line
          data-link="strongest"
          data-pair={`${strongFrom.name}|${strongTo.name}`}
          x1={strongFrom.x}
          y1={strongFrom.y}
          x2={strongTo.x}
          y2={strongTo.y}
          className="stroke-accent"
          strokeWidth={3}
          {...step(lastStep)}
        />
        <text
          x={(strongFrom.x + strongTo.x) / 2 - 10}
          y={(strongFrom.y + strongTo.y) / 2 - 8}
          textAnchor="end"
          className="figure-label fill-accent-ink font-mono text-[11px]"
          {...step(lastStep)}
        >
          {t('strongest')}
        </text>

        {NODES.map((node, index) => {
          const label = labelPosition(index, node)
          return (
            <g key={node.name}>
              <rect x={node.x - NODE / 2} y={node.y - NODE / 2} width={NODE} height={NODE} shapeRendering="crispEdges" className="fill-fg" />
              <text x={label.x} y={label.y} textAnchor={label.anchor} className="figure-label fill-fg font-mono text-[11px]">
                {node.name}
              </text>
            </g>
          )
        })}
      </svg>
    </FigureFrame>
  )
}
