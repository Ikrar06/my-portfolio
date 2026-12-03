import { useTranslations } from 'next-intl'
import { Drawing, NARROW_WIDTH, Sheet, WIDE_WIDTH, type DrawingLayout } from '@/components/figure/drawing'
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
const NODE = 8
const HIT = 28

type Layout = {
  id: DrawingLayout
  width: number
  height: number
  centre: { x: number; y: number }
  radius: { x: number; y: number }
  /**
   * Where the names go when there is no room for them beside the nodes: the
   * nodes carry numbers and the names are keyed below, in two columns.
   */
  legend?: { columns: readonly [number, number]; top: number; pitch: number }
}

const WIDE: Layout = { id: 'wide', width: WIDE_WIDTH, height: 320, centre: { x: 288, y: 160 }, radius: { x: 132, y: 108 } }

const NARROW: Layout = {
  id: 'narrow',
  width: NARROW_WIDTH,
  height: 312,
  centre: { x: 152, y: 124 },
  radius: { x: 104, y: 88 },
  legend: { columns: [12, 172], top: 262, pitch: 18 },
}

type Point = { x: number; y: number }

/** Nodes on a hexagon, the first at the top, going clockwise. */
const nodesOf = ({ centre, radius }: Layout) =>
  COMPLAINTS.map((name, index) => {
    const angle = (-90 + index * 60) * (Math.PI / 180)
    return { name, x: Math.round(centre.x + radius.x * Math.cos(angle)), y: Math.round(centre.y + radius.y * Math.sin(angle)) }
  })

const isStrongest = (a: number, b: number) => a === STRONGEST[0] && b === STRONGEST[1]

/** A label goes above the top node, below the bottom one and outside the rest. */
function labelPosition(index: number, node: Point, centre: Point) {
  if (index === 0) return { x: node.x, y: node.y - 14, anchor: 'middle' as const }
  if (index === 3) return { x: node.x, y: node.y + 24, anchor: 'middle' as const }
  const right = node.x > centre.x
  return { x: node.x + (right ? 14 : -14), y: node.y + 4, anchor: right ? ('start' as const) : ('end' as const) }
}

/** Beats between the start of one link and the next. */
const LINK_BEATS = 0.6

function ComplaintGraphDrawing({ layout }: { layout: Layout }) {
  const t = useTranslations('work.figures.nyc')
  const nodes = nodesOf(layout)
  /** Every pair once, in the order the links are drawn. */
  const links = nodes.flatMap((from, a) => nodes.slice(a + 1).map((to, offset) => ({ a, b: a + 1 + offset, from, to })))
  const [strongFrom, strongTo] = [nodes[STRONGEST[0]], nodes[STRONGEST[1]]]
  // The ordinary links are drawn one after another; the strongest is drawn last, slower, and then named.
  const strongestAt = (links.length - 1) * LINK_BEATS + 4
  const { legend } = layout

  return (
    <Drawing layout={layout.id} width={layout.width} height={layout.height} label={t('alt')}>
      {links
        .filter(({ a, b }) => !isStrongest(a, b))
        .map(({ a, b, from, to }, index) => (
          <line
            key={`${a}-${b}`}
            data-link="pair"
            data-ends={`${a} ${b}`}
            data-pair={`${from.name}|${to.name}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            strokeWidth={1}
            {...step(index * LINK_BEATS, 'line', 460)}
          />
        ))}
      <line
        data-link="strongest"
        data-ends={`${STRONGEST[0]} ${STRONGEST[1]}`}
        data-pair={`${strongFrom.name}|${strongTo.name}`}
        x1={strongFrom.x}
        y1={strongFrom.y}
        x2={strongTo.x}
        y2={strongTo.y}
        className="stroke-accent"
        strokeWidth={3}
        {...step(strongestAt, 'line', 820)}
      />
      <text
        x={(strongFrom.x + strongTo.x) / 2 - 10}
        y={(strongFrom.y + strongTo.y) / 2 - 8}
        textAnchor="end"
        className="figure-label fill-accent-ink font-mono text-[11px]"
        {...step(strongestAt + 9)}
      >
        {t('strongest')}
      </text>

      {nodes.map((node, index) => {
        const label = labelPosition(index, node, layout.centre)
        return (
          <g key={node.name} data-node={index} className="graph-node">
            {/* A target the size of a fingertip around the small square, so a node is easy to point at. */}
            <rect x={node.x - HIT / 2} y={node.y - HIT / 2} width={HIT} height={HIT} fill="none" pointerEvents="all" />
            <rect
              data-node-mark
              x={node.x - NODE / 2}
              y={node.y - NODE / 2}
              width={NODE}
              height={NODE}
              shapeRendering="crispEdges"
              className="fill-fg"
            />
            {legend ? (
              <text data-node-number x={label.x} y={label.y} textAnchor={label.anchor} className="figure-label fill-fg font-mono text-[11px]">
                {index + 1}
              </text>
            ) : (
              <text x={label.x} y={label.y} textAnchor={label.anchor} className="figure-label fill-fg font-mono text-[11px]">
                {node.name}
              </text>
            )}
          </g>
        )
      })}

      {legend
        ? nodes.map((node, index) => (
            <text
              key={node.name}
              data-legend
              x={legend.columns[index < 3 ? 0 : 1]}
              y={legend.top + (index % 3) * legend.pitch}
              className="fill-fg font-mono text-[11px]"
            >
              {`${index + 1} ${node.name}`}
            </text>
          ))
        : null}
    </Drawing>
  )
}

/**
 * The finding of the NYC 311 study as a drawing: six complaint types, every
 * pair of them linked. Played in steps, the links are drawn node by node, and
 * the strongest pair is marked last with its lift. Opened, the ordinary links
 * recede and the strongest pair stands out; pointing at one complaint lights
 * the five links it has (styles/globals.css, "FIG. 03").
 */
export function ComplaintGraphFigure({ number }: { number: string }) {
  const t = useTranslations('work.figures.nyc')

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <Sheet>
        <ComplaintGraphDrawing layout={WIDE} />
        <ComplaintGraphDrawing layout={NARROW} />
      </Sheet>
    </FigureFrame>
  )
}
