import { DotPattern } from '@/components/figure/dot-pattern'

/** Every glyph is drawn on the same small sheet, at one unit per pixel on a wide screen. */
export const GLYPH_WIDTH = 144
export const GLYPH_HEIGHT = 88

const LINE = { className: 'stroke-fg', strokeWidth: 1, fill: 'none' } as const
const MARK = 8

type Fill = (density: number) => string

/** The one blue mark of a glyph: what the project is about, at a glance. */
const Mark = ({ x, y }: { x: number; y: number }) => <rect data-glyph-mark x={x} y={y} width={MARK} height={MARK} className="fill-accent" />

/** Readings over time with the latest one marked: the greenhouse monitor. */
function Readings() {
  const points = [[12, 60], [28, 52], [44, 56], [60, 36], [76, 44], [92, 28], [108, 32], [124, 20]] as const
  return (
    <>
      <line x1={12} y1={72} x2={132} y2={72} {...LINE} />
      <line x1={12} y1={40} x2={132} y2={40} className="stroke-subtle" strokeWidth={1} strokeDasharray="2 4" />
      <polyline points={points.map(([x, y]) => `${x},${y}`).join(' ')} {...LINE} />
      {points.slice(0, -1).map(([x, y]) => (
        <rect key={x} x={x - 2} y={y - 2} width={4} height={4} className="fill-fg" />
      ))}
      <Mark x={120} y={16} />
    </>
  )
}

/** Three classes of sentiment, one of them the finding: the news sentiment model. */
function Classes({ fill }: { fill: Fill }) {
  return (
    <>
      <line x1={20} y1={12} x2={20} y2={76} {...LINE} />
      <rect x={20} y={16} width={72} height={12} fill={fill(4)} />
      <rect x={20} y={38} width={44} height={12} fill={fill(8)} />
      <rect x={20} y={60} width={100} height={12} fill={fill(13)} />
      <Mark x={124} y={62} />
    </>
  )
}

/** A population of agents, a few of them acting differently: the review simulation. */
function Agents({ fill }: { fill: Fill }) {
  const odd = new Set(['1-1', '4-0', '5-2', '2-3'])
  return (
    <>
      {Array.from({ length: 7 }, (_, column) =>
        Array.from({ length: 4 }, (_, row) => {
          const key = `${column}-${row}`
          const [x, y] = [16 + column * 16, 12 + row * 18]
          if (key === '3-2') return <Mark key={key} x={x} y={y} />
          return odd.has(key) ? <rect key={key} x={x} y={y} width={MARK} height={MARK} className="fill-fg" /> : <rect key={key} x={x} y={y} width={MARK} height={MARK} fill={fill(6)} />
        }),
      )}
    </>
  )
}

/** A question and its answer: the anamnesis chatbot. */
function Dialogue({ fill }: { fill: Fill }) {
  return (
    <>
      <rect x={12.5} y={14.5} width={76} height={22} {...LINE} />
      <rect x={20} y={22} width={48} height={8} fill={fill(6)} />
      <rect x={56} y={50} width={76} height={24} fill={fill(12)} />
      <rect x={55.5} y={49.5} width={77} height={25} {...LINE} />
      <Mark x={40} y={58} />
    </>
  )
}

/** A car on a track, sensing ahead: the reinforcement-learning driver. */
function Track() {
  return (
    <>
      <rect x={12.5} y={12.5} width={119} height={63} {...LINE} />
      <rect x={36.5} y={32.5} width={71} height={23} {...LINE} />
      <line x1={52} y1={22} x2={84} y2={13} className="stroke-subtle" strokeWidth={1} />
      <line x1={52} y1={22} x2={88} y2={22} className="stroke-subtle" strokeWidth={1} />
      <line x1={52} y1={22} x2={84} y2={32} className="stroke-subtle" strokeWidth={1} />
      <Mark x={44} y={18} />
    </>
  )
}

/** One picture, thin with haze on one side and whole on the other: the dehazing method. */
function Haze({ fill }: { fill: Fill }) {
  return (
    <>
      <rect x={12} y={12} width={60} height={64} fill={fill(3)} />
      <rect x={72} y={12} width={60} height={64} fill={fill(12)} />
      <rect x={12.5} y={12.5} width={119} height={63} {...LINE} />
      <line x1={72.5} y1={6} x2={72.5} y2={82} {...LINE} />
      <Mark x={68} y={40} />
    </>
  )
}

/** Budget against what was spent, one line over: the finance dashboard. */
function Bars({ fill }: { fill: Fill }) {
  const heights = [28, 44, 36, 56, 24]
  return (
    <>
      <line x1={12} y1={76} x2={132} y2={76} {...LINE} />
      {heights.map((height, index) => (
        <rect key={index} x={20 + index * 22} y={76 - height} width={14} height={height} fill={fill(index === 3 ? 13 : 7)} />
      ))}
      <Mark x={89} y={8} />
    </>
  )
}

/** Customers as points joined to their branch: the sales map. */
function Points() {
  const hub = [72, 44] as const
  const places = [[20, 20], [36, 68], [112, 16], [124, 60], [88, 76], [48, 36]] as const
  return (
    <>
      {places.map(([x, y]) => (
        <line key={`${x}-${y}`} x1={hub[0]} y1={hub[1]} x2={x} y2={y} className="stroke-subtle" strokeWidth={1} />
      ))}
      {places.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 3} y={y - 3} width={6} height={6} className="fill-fg" />
      ))}
      <Mark x={hub[0] - 4} y={hub[1] - 4} />
    </>
  )
}

/** A code to scan at the table, and the order it opens: the cafe system. */
function Code({ fill }: { fill: Fill }) {
  const cells = ['0-0', '1-0', '2-0', '0-1', '2-1', '0-2', '1-2', '2-2', '4-0', '6-0', '4-2', '5-1', '6-2', '0-4', '2-4', '1-5', '0-6', '2-6', '4-4', '5-5', '6-4', '4-6', '6-6', '3-3']
  return (
    <>
      {cells.map((cell) => {
        const [column, row] = cell.split('-').map(Number)
        return <rect key={cell} x={12 + column * 8} y={16 + row * 8} width={8} height={8} className="fill-fg" />
      })}
      <rect x={84} y={20} width={48} height={8} fill={fill(10)} />
      <rect x={84} y={36} width={36} height={8} fill={fill(6)} />
      <rect x={84} y={52} width={44} height={8} fill={fill(6)} />
      <Mark x={36} y={40} />
    </>
  )
}

/** Stages in a row with a gate between them: the agent pipeline. */
function Stages({ fill }: { fill: Fill }) {
  return (
    <>
      <line x1={12} y1={44.5} x2={132} y2={44.5} {...LINE} />
      {[12, 44, 108].map((x, index) => (
        <g key={x}>
          <rect x={x} y={32} width={24} height={24} className="fill-bg" />
          <rect x={x} y={32} width={24} height={24} fill={fill(5 + index * 4)} />
          <rect x={x + 0.5} y={32.5} width={23} height={23} {...LINE} />
        </g>
      ))}
      <rect x={76} y={28} width={24} height={32} className="fill-bg" />
      <rect x={76.5} y={28.5} width={23} height={31} {...LINE} />
      <Mark x={84} y={40} />
    </>
  )
}

const GLYPHS: Readonly<Record<string, (props: { fill: Fill }) => React.ReactNode>> = {
  'smartfarm-tonasa': Readings,
  'absa-financial-news': Classes,
  'ecommerce-trust-simulation': Agents,
  'chatbot-pustu': Dialogue,
  'self-driving-car-rl': Track,
  'dehazing-dcp-from-scratch': Haze,
  'iconnet-opex-dashboard': Bars,
  'iconnet-sales-dashboard': Points,
  'cirebon-kuring-cafe': Code,
  'agent-hub': Stages,
}

/** Dot densities the glyphs draw with. */
const DENSITIES = [3, 4, 5, 6, 7, 8, 9, 10, 12, 13] as const

export const hasGlyph = (slug: string) => slug in GLYPHS

/**
 * A small drawing that stands for one project in the indexed list: the same
 * sheet, the same dots and lines, and one blue mark each, so ten very
 * different projects read as one set. It is decoration beside the project's
 * name. A project with no glyph gets none.
 */
export function WorkGlyph({ slug }: { slug: string }) {
  const Glyph = GLYPHS[slug]
  if (!Glyph) return null
  const fill: Fill = (density) => `url(#glyph-${slug}-${density})`

  return (
    <svg
      data-glyph={slug}
      aria-hidden="true"
      width={GLYPH_WIDTH}
      height={GLYPH_HEIGHT}
      viewBox={`0 0 ${GLYPH_WIDTH} ${GLYPH_HEIGHT}`}
      shapeRendering="crispEdges"
      className="block h-auto w-full border border-line bg-bg"
    >
      <defs>
        {DENSITIES.map((density) => (
          <DotPattern key={density} id={`glyph-${slug}-${density}`} density={density} />
        ))}
      </defs>
      <Glyph fill={fill} />
    </svg>
  )
}
