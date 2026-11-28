import { useTranslations } from 'next-intl'
import { DotPattern } from '@/components/figure/dot-pattern'
import { FigureFrame, step } from '@/components/figure/figure-frame'

/** Instagram followers of GDG on Campus UNHAS at the start and end of his term. */
const FOLLOWERS = { before: 2800, after: 4100 }

const WIDTH = 576
const HEIGHT = 320
const BASELINE = 264
/** Height of the taller bar; the other is drawn in proportion. */
const FULL_HEIGHT = 200
const BAR_WIDTH = 120
/** Top of the taller bar, where the notes beside the bars begin. */
const TOP = BASELINE - FULL_HEIGHT
/** Left edge of the notes: 144 units are free between here and the frame's margin. */
const NOTES_X = 424
const BARS = {
  before: { x: 96, height: Math.round((FOLLOWERS.before / FOLLOWERS.after) * FULL_HEIGHT) },
  after: { x: 280, height: FULL_HEIGHT },
}

/**
 * Community growth as a drawing: two bars in proportion to the follower counts
 * at the start and end of the term. On hover the second bar arrives, then the
 * change, then the record month.
 */
export function GrowthFigure({ number }: { number: string }) {
  const t = useTranslations('leadership.figure')

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <svg
        role="img"
        aria-label={t('alt')}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        shapeRendering="crispEdges"
        className="h-auto w-full max-w-[36rem] border border-line"
      >
        <defs>
          <DotPattern id="growth-before" density={5} />
          <DotPattern id="growth-after" density={11} />
        </defs>

        <line x1={48} y1={BASELINE} x2={WIDTH - 48} y2={BASELINE} className="stroke-fg" strokeWidth={1} />

        <rect data-bar="before" x={BARS.before.x} y={BASELINE - BARS.before.height} width={BAR_WIDTH} height={BARS.before.height} className="fill-bg stroke-fg" strokeWidth={1} />
        <rect x={BARS.before.x} y={BASELINE - BARS.before.height} width={BAR_WIDTH} height={BARS.before.height} fill="url(#growth-before)" />
        <text x={BARS.before.x} y={BASELINE - BARS.before.height - 10} className="fill-fg font-mono text-[13px]">
          {t('before')}
        </text>

        <g {...step(1)}>
          <rect data-bar="after" x={BARS.after.x} y={BASELINE - BARS.after.height} width={BAR_WIDTH} height={BARS.after.height} className="fill-bg stroke-fg" strokeWidth={1} />
          <rect x={BARS.after.x} y={BASELINE - BARS.after.height} width={BAR_WIDTH} height={BARS.after.height} fill="url(#growth-after)" />
          <text x={BARS.after.x} y={BASELINE - BARS.after.height - 10} className="fill-fg font-mono text-[13px]">
            {t('after')}
          </text>
        </g>

        <text x={BARS.before.x} y={BASELINE + 22} className="fill-muted font-mono text-[11px]">
          {t('unit')}
        </text>

        <g {...step(2)}>
          <rect x={NOTES_X} y={TOP} width={12} height={12} className="fill-accent" />
          <text x={NOTES_X + 20} y={TOP + 11} className="fill-accent-ink font-mono text-[13px]">
            {t('change')}
          </text>
        </g>

        <g data-record {...step(3)}>
          <text x={NOTES_X} y={TOP + 46} className="fill-muted font-mono text-[11px]">
            {t('recordLabel')}
          </text>
          <text x={NOTES_X} y={TOP + 64} className="fill-fg font-mono text-[13px]">
            {t('recordValue')}
          </text>
        </g>
      </svg>
    </FigureFrame>
  )
}
