import { useTranslations } from 'next-intl'
import { RampPattern } from '@/components/figure/ramp-pattern'
import { Drawing, NARROW_WIDTH, Sheet, WIDE_WIDTH, type DrawingLayout } from '@/components/figure/drawing'
import { FigureFrame, step } from '@/components/figure/figure-frame'

/** Instagram followers of GDG on Campus UNHAS at the start and end of his term. */
const FOLLOWERS = { before: 2800, after: 4100 }

type Layout = {
  id: DrawingLayout
  width: number
  height: number
  baseline: number
  /** Height of the taller bar; the other is drawn in proportion. */
  fullHeight: number
  barWidth: number
  /** Left edge of each bar. */
  before: number
  after: number
  /** Where the baseline rule starts and ends. */
  rule: readonly [number, number]
  /** Top-left of the change marker, and of the two record lines. */
  change: { x: number; y: number }
  record: { x: number; y: number }
}

/**
 * The two bars take most of the sheet and the notes sit beside them: 144
 * units are free between the taller bar and the frame's margin.
 */
const WIDE: Layout = {
  id: 'wide',
  width: WIDE_WIDTH,
  height: 448,
  baseline: 380,
  fullHeight: 288,
  barWidth: 144,
  before: 56,
  after: 232,
  rule: [32, 544],
  change: { x: 424, y: 92 },
  record: { x: 424, y: 138 },
}

/** Notes sit under the bars. */
const NARROW: Layout = {
  id: 'narrow',
  width: NARROW_WIDTH,
  height: 296,
  baseline: 196,
  fullHeight: 152,
  barWidth: 88,
  before: 24,
  after: 136,
  rule: [12, 292],
  change: { x: 24, y: 250 },
  record: { x: 136, y: 254 },
}

function GrowthDrawing({ layout }: { layout: Layout }) {
  const t = useTranslations('leadership.figure')
  const { baseline, barWidth } = layout
  const heights = { before: Math.round((FOLLOWERS.before / FOLLOWERS.after) * layout.fullHeight), after: layout.fullHeight }
  const pattern = (name: string) => `growth-${name}-${layout.id}`
  const growth = heights.after - heights.before

  return (
    <Drawing layout={layout.id} width={layout.width} height={layout.height} label={t('alt')} crisp>
      <defs>
        {/* Both bars as they stood before, lit from the top; the growth on top in the accent, densest at its peak. */}
        <RampPattern id={pattern('before')} y={baseline - heights.before} height={heights.before} from={0.6} to={0.08} className="fill-fg" />
        <RampPattern id={pattern('growth')} y={baseline - heights.after} height={growth} from={0.95} to={0.6} />
      </defs>

      <line x1={layout.rule[0]} y1={baseline} x2={layout.rule[1]} y2={baseline} className="stroke-fg" strokeWidth={1} />

      <g {...step(0, 'grow')}>
        <rect data-bar="before" x={layout.before} y={baseline - heights.before} width={barWidth} height={heights.before} className="fill-bg stroke-fg" strokeWidth={1} />
        <rect x={layout.before} y={baseline - heights.before} width={barWidth} height={heights.before} fill={`url(#${pattern('before')})`} />
      </g>
      <text x={layout.before} y={baseline - heights.before - 10} className="fill-fg font-mono text-[13px]" {...step(6)}>
        {t('before')}
      </text>

      {/* The taller bar is a stack: as much as before, and the growth laid on top, which lifts off when the figure opens. */}
      <g {...step(4, 'grow', 820)}>
        {/* The bar's whole extent, unpainted: what it measures, whether the growth is lifted or not. */}
        <rect data-bar="after" x={layout.after} y={baseline - heights.after} width={barWidth} height={heights.after} fill="none" />
        <rect x={layout.after} y={baseline - heights.before} width={barWidth} height={heights.before} className="fill-bg stroke-fg" strokeWidth={1} />
        <rect x={layout.after} y={baseline - heights.before} width={barWidth} height={heights.before} fill={`url(#${pattern('before')})`} />
        <g data-growth className="growth-slab">
          <rect x={layout.after} y={baseline - heights.after} width={barWidth} height={growth} className="fill-bg stroke-fg" strokeWidth={1} />
          <rect x={layout.after} y={baseline - heights.after} width={barWidth} height={growth} fill={`url(#${pattern('growth')})`} />
        </g>
      </g>
      <line
        data-level
        x1={layout.before}
        y1={baseline - heights.before}
        x2={layout.after + barWidth}
        y2={baseline - heights.before}
        className="growth-level stroke-accent"
        strokeWidth={1}
        strokeDasharray="4 4"
      />
      <text x={layout.after} y={baseline - heights.after - 10} className="growth-slab-label fill-fg font-mono text-[13px]" {...step(13)}>
        {t('after')}
      </text>

      <text x={layout.before} y={baseline + 22} className="fill-muted font-mono text-[11px]">
        {t('unit')}
      </text>

      <g {...step(16)}>
        <rect x={layout.change.x} y={layout.change.y} width={12} height={12} className="fill-accent" />
        <text x={layout.change.x + 20} y={layout.change.y + 11} className="fill-accent-ink font-mono text-[13px]">
          {t('change')}
        </text>
      </g>

      <g data-record {...step(19)}>
        <text x={layout.record.x} y={layout.record.y} className="fill-muted font-mono text-[11px]">
          {t('recordLabel')}
        </text>
        <text x={layout.record.x} y={layout.record.y + 18} className="fill-fg font-mono text-[13px]">
          {t('recordValue')}
        </text>
      </g>
    </Drawing>
  )
}

/**
 * Community growth as a drawing: two bars in proportion to the follower counts
 * at the start and end of the term. The first bar rises, then the taller
 * second one, then the change between them and the record month. The taller
 * bar is drawn as a stack, the old count with the growth laid on top; when the
 * figure opens the growth lifts off it and the old level is ruled across both.
 */
export function GrowthFigure({ number }: { number: string }) {
  const t = useTranslations('leadership.figure')

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <Sheet>
        <GrowthDrawing layout={WIDE} />
        <GrowthDrawing layout={NARROW} />
      </Sheet>
    </FigureFrame>
  )
}
