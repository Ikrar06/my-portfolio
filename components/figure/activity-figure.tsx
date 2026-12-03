import type { CSSProperties } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { Drawing, NARROW_WIDTH, Sheet, WIDE_WIDTH, type DrawingLayout } from '@/components/figure/drawing'
import { FigureFrame, step } from '@/components/figure/figure-frame'
import { inkedCells } from '@/lib/design/bayer'
import type { Activity, ActivityDay, ActivityLevel } from '@/lib/github/activity'

/** A day is an 8-unit cell, two tiles of the 2-unit dot, on a 10-unit pitch. */
const CELL = 8
const PITCH = 10
const DOT = 2
/** The calendar never shows more than a year of weeks, whatever GitHub sends. */
const MAX_WEEKS = 53
/** Dots inked out of 16 for GitHub's four quartiles of a working day. */
const DENSITY: Record<Exclude<ActivityLevel, 0>, number> = { 1: 4, 2: 8, 3: 12, 4: 16 }
const LEVELS: readonly ActivityLevel[] = [0, 1, 2, 3, 4]
/** A month is named only when it has this many columns before the next name. */
const MONTH_ROOM = 3
/** Monday, Wednesday and Friday name their rows; 2024-01-01 was a Monday. */
const NAMED_WEEKDAYS = [1, 3, 5] as const
const A_MONDAY = Date.UTC(2024, 0, 1)
const DAY_MS = 86_400_000
/** Beats between one week and the next as the year sweeps in. */
const WEEK_BEATS = 0.14

type Band = {
  /** Left edge of the first week and top of the Sunday row. */
  x: number
  y: number
  /** Which share of the weeks this band draws, as [from, to) fractions of the year. */
  share: readonly [number, number]
}

type Layout = {
  id: DrawingLayout
  width: number
  height: number
  bands: readonly Band[]
  weekdays: boolean
  legend: { x: number; y: number }
  busiest: { x: number; y: number }
}

/** One band: the year reads left to right with the weekdays named at its left. */
const WIDE: Layout = {
  id: 'wide',
  width: WIDE_WIDTH,
  height: 148,
  bands: [{ x: 40, y: 30, share: [0, 1] }],
  weekdays: true,
  legend: { x: 40, y: 122 },
  busiest: { x: 330, y: 122 },
}

/** Two bands, the older half of the year over the newer, so a day keeps its size on a phone. */
const NARROW: Layout = {
  id: 'narrow',
  width: NARROW_WIDTH,
  height: 276,
  bands: [
    { x: 18, y: 34, share: [0, 0.5] },
    { x: 18, y: 136, share: [0.5, 1] },
  ],
  weekdays: false,
  legend: { x: 18, y: 228 },
  busiest: { x: 18, y: 252 },
}

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

/** The cell of one level, drawn once per drawing and stamped for every day. */
function LevelCell({ id, level }: { id: string; level: ActivityLevel }) {
  if (level === 0) {
    return (
      <g id={id}>
        <rect x={(CELL - DOT) / 2} y={(CELL - DOT) / 2} width={DOT} height={DOT} className="fill-subtle" />
      </g>
    )
  }
  return (
    <g id={id}>
      {inkedCells(DENSITY[level]).map(({ column, row }) => (
        <rect key={`${column}-${row}`} x={column * DOT} y={row * DOT} width={DOT} height={DOT} className="fill-fg" />
      ))}
    </g>
  )
}

function ActivityDrawing({ layout, activity }: { layout: Layout; activity: Activity }) {
  const t = useTranslations('about.activity')
  const format = useFormatter()
  const weeks = activity.weeks.slice(-MAX_WEEKS)
  const cell = (level: ActivityLevel) => `activity-${layout.id}-${level}`
  const month = (iso: string) => format.dateTime(asDate(iso), { month: 'short', timeZone: 'UTC' })
  const busiest = activity.busiest
  /** The beat on which the sweep of weeks has ended. */
  const after = weeks.length * WEEK_BEATS
  /** Each week's work as a share of the busiest week's, which sets how far its column rises when the figure opens. */
  const totals = weeks.map((week) => week.reduce((sum, day) => sum + day.count, 0))
  const most = Math.max(1, ...totals)
  const share = new Map(weeks.map((week, index) => [week[0].date, Math.round((totals[index] / most) * 100) / 100]))

  const drawDay = (day: ActivityDay, x: number, y: number) =>
    busiest && day.date === busiest.date ? (
      <rect key={day.date} data-day={day.date} data-level={day.level} data-busiest x={x} y={y} width={CELL} height={CELL} className="fill-accent" />
    ) : (
      <use key={day.date} data-day={day.date} data-level={day.level} href={`#${cell(day.level)}`} x={x} y={y} />
    )

  return (
    <Drawing
      layout={layout.id}
      width={layout.width}
      height={layout.height}
      label={t('alt', { total: activity.total, activeDays: activity.activeDays, repositories: activity.repositories })}
      crisp
    >
      <defs>
        {LEVELS.map((level) => (
          <LevelCell key={level} id={cell(level)} level={level} />
        ))}
      </defs>

      {layout.bands.map((band) => {
        const first = Math.round(band.share[0] * weeks.length)
        const shown = weeks.slice(first, Math.round(band.share[1] * weeks.length))
        // A month is named over the first week that starts in it, when there is room before the next one.
        const starts = shown.flatMap((week, column) => (column > 0 && week[0].date.slice(0, 7) !== shown[column - 1][0].date.slice(0, 7) ? [column] : []))
        const named = starts.filter((column, index) => (starts[index + 1] ?? shown.length) - column >= MONTH_ROOM)

        return (
          <g key={band.y}>
            {named.map((column) => (
              <text key={column} x={band.x + column * PITCH} y={band.y - 8} className="fill-muted font-mono text-[11px]">
                {month(shown[column][0].date)}
              </text>
            ))}
            {layout.weekdays
              ? NAMED_WEEKDAYS.map((weekday) => (
                  <text key={weekday} x={band.x - 8} y={band.y + weekday * PITCH + CELL} textAnchor="end" className="fill-muted font-mono text-[11px]">
                    {format.dateTime(new Date(A_MONDAY + (weekday - 1) * DAY_MS), { weekday: 'short', timeZone: 'UTC' })}
                  </text>
                ))
              : null}
            {shown.map((week, column) => (
              // The year arrives week by week, left to right, as one sweep across both bands.
              <g key={week[0].date} data-week={week[0].date} className="activity-week" style={{ '--w': share.get(week[0].date) ?? 0 } as CSSProperties}>
                <g {...step((first + column) * WEEK_BEATS, 'pop', 220)}>
                  {week.map((day) => drawDay(day, band.x + column * PITCH, band.y + day.weekday * PITCH))}
                </g>
              </g>
            ))}
          </g>
        )
      })}

      <g {...step(after + 2)}>
        <text x={layout.legend.x} y={layout.legend.y + CELL} className="fill-muted font-mono text-[11px]">
          {t('less')}
        </text>
        {LEVELS.map((level, index) => (
          <use key={level} href={`#${cell(level)}`} x={layout.legend.x + 44 + index * PITCH} y={layout.legend.y} />
        ))}
        <text x={layout.legend.x + 44 + LEVELS.length * PITCH + 6} y={layout.legend.y + CELL} className="fill-muted font-mono text-[11px]">
          {t('more')}
        </text>
      </g>

      {busiest ? (
        <g data-busiest-note {...step(after + 5)}>
          <rect x={layout.busiest.x} y={layout.busiest.y} width={CELL} height={CELL} className="fill-accent" />
          <text x={layout.busiest.x + CELL + 8} y={layout.busiest.y + CELL} className="fill-accent-ink font-mono text-[11px]">
            {t('busiest', { count: busiest.count, date: format.dateTime(asDate(busiest.date), { day: 'numeric', month: 'short', timeZone: 'UTC' }) })}
          </text>
        </g>
      ) : null}
    </Drawing>
  )
}

/**
 * A year of work on GitHub as a calendar: a column per week, a row per
 * weekday, each day carrying tone by how much was done. The busiest day is
 * the one orange mark. Opened, each week's column rises by how much was done
 * that week, so the calendar stands up into the rhythm of the year.
 */
export function ActivityFigure({ number, activity }: { number: string; activity: Activity }) {
  const t = useTranslations('about.activity')

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <Sheet>
        <ActivityDrawing layout={WIDE} activity={activity} />
        <ActivityDrawing layout={NARROW} activity={activity} />
      </Sheet>
    </FigureFrame>
  )
}
