import { useFormatter, useTranslations } from 'next-intl'
import { ActivityPointer } from '@/components/figure/activity-pointer'
import { Drawing, NARROW_WIDTH, Sheet, WIDE_WIDTH, type DrawingLayout } from '@/components/figure/drawing'
import { FigureFrame, step } from '@/components/figure/figure-frame'
import { rampCells } from '@/lib/dither/core'
import type { Activity, ActivityDay, ActivityLevel } from '@/lib/github/activity'

/** The calendar never shows more than a year of weeks, whatever GitHub sends. */
const MAX_WEEKS = 53
/** Dots are always two units: the grain of every figure. */
const DOT = 2
/**
 * The tone of GitHub's four quartiles of a working day, from a light scatter
 * to solid. Inside a day the dots are a little denser at the top than at the
 * foot, the same fall of light as the plates of figure zero.
 */
const TONE: Record<Exclude<ActivityLevel, 0>, number> = { 1: 0.2, 2: 0.42, 3: 0.66, 4: 1 }
const FALL = 0.14
const LEVELS: readonly ActivityLevel[] = [0, 1, 2, 3, 4]
/** Monday, Wednesday and Friday name their rows; 2024-01-01 was a Monday. */
const NAMED_WEEKDAYS = [1, 3, 5] as const
const A_MONDAY = Date.UTC(2024, 0, 1)
const DAY_MS = 86_400_000
/** Beats between one week and the next as the year is printed, left to right. */
const WEEK_BEATS = 0.09
/** How long one week takes to be laid down, top to bottom. */
const PRINT_MS = 180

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
  /** A day's square and the step from one to the next. */
  cell: number
  pitch: number
  bands: readonly Band[]
  weekdays: boolean
  /** Columns a month's name needs before the next one. */
  monthRoom: number
  legend: { x: number; y: number }
  readout: { x: number; y: number }
  /** Which screens show it. */
  shownOn?: string
}

/** From 80rem the calendar spans the sheet: a day is 16 units, eight dots of two, a full 8x8 Bayer screen. */
const FULL: Layout = {
  id: 'full',
  width: 1120,
  height: 222,
  cell: 16,
  pitch: 20,
  bands: [{ x: 50, y: 34, share: [0, 1] }],
  weekdays: true,
  monthRoom: 3,
  legend: { x: 50, y: 194 },
  readout: { x: 1104, y: 202 },
}

/** Between 40rem and 80rem: one band of 8-unit days. */
const WIDE: Layout = {
  id: 'wide',
  width: WIDE_WIDTH,
  height: 152,
  cell: 8,
  pitch: 10,
  bands: [{ x: 40, y: 30, share: [0, 1] }],
  weekdays: true,
  monthRoom: 3,
  legend: { x: 40, y: 124 },
  readout: { x: 570, y: 132 },
  shownOn: 'hidden sm:block xl:hidden',
}

/** Two bands, the older half of the year over the newer, so a day keeps its size on a phone. */
const NARROW: Layout = {
  id: 'narrow',
  width: NARROW_WIDTH,
  height: 280,
  cell: 8,
  pitch: 10,
  bands: [
    { x: 18, y: 34, share: [0, 0.5] },
    { x: 18, y: 136, share: [0.5, 1] },
  ],
  weekdays: false,
  monthRoom: 3,
  legend: { x: 18, y: 228 },
  readout: { x: 18, y: 264 },
}

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

/** The square of one level, drawn once per drawing and stamped for every day. */
function LevelCell({ id, level, cell }: { id: string; level: ActivityLevel; cell: number }) {
  if (level === 0) {
    return (
      <g id={id}>
        <rect width={cell} height={cell} className="fill-surface" />
      </g>
    )
  }
  const tone = TONE[level]
  const dots = cell / DOT
  return (
    <g id={id}>
      {rampCells({ columns: dots, rows: dots, from: Math.min(1, tone + FALL), to: tone === 1 ? 1 : Math.max(0.05, tone - FALL) }).map(({ column, row }) => (
        <rect key={`${column}-${row}`} x={column * DOT} y={row * DOT} width={DOT} height={DOT} className="fill-accent-dot" />
      ))}
    </g>
  )
}

function ActivityDrawing({ layout, activity }: { layout: Layout; activity: Activity }) {
  const t = useTranslations('about.activity')
  const format = useFormatter()
  const weeks = activity.weeks.slice(-MAX_WEEKS)
  const { cell, pitch } = layout
  const level = (value: ActivityLevel) => `activity-${layout.id}-${value}`
  const month = (iso: string) => format.dateTime(asDate(iso), { month: 'short', timeZone: 'UTC' })
  const short = (iso: string) => format.dateTime(asDate(iso), { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const busiest = activity.busiest
  const rest = busiest ? t('busiest', { count: busiest.count, date: short(busiest.date) }) : ''
  /** The beat on which the last week has started to print. */
  const after = weeks.length * WEEK_BEATS
  /** The outline round the day pointed at stands this far outside it. */
  const reach = cell >= 16 ? 2 : 1

  const drawDay = (day: ActivityDay, x: number, y: number) => {
    const named = { 'data-day': day.date, 'data-level': day.level, 'data-label': t('day', { date: short(day.date), count: day.count }), x, y }
    return busiest && day.date === busiest.date ? (
      <rect key={day.date} {...named} data-busiest width={cell} height={cell} className="fill-accent" />
    ) : (
      <use key={day.date} {...named} href={`#${level(day.level)}`} />
    )
  }

  return (
    <Drawing
      layout={layout.id}
      width={layout.width}
      height={layout.height}
      label={t('alt', { total: activity.total, activeDays: activity.activeDays, repositories: activity.repositories })}
      shownOn={layout.shownOn}
      crisp
    >
      <defs>
        {LEVELS.map((value) => (
          <LevelCell key={value} id={level(value)} level={value} cell={cell} />
        ))}
      </defs>

      {layout.bands.map((band) => {
        const first = Math.round(band.share[0] * weeks.length)
        const shown = weeks.slice(first, Math.round(band.share[1] * weeks.length))
        // A month is named over the first week that starts in it, when there is room before the next one.
        const starts = shown.flatMap((week, column) => (column > 0 && week[0].date.slice(0, 7) !== shown[column - 1][0].date.slice(0, 7) ? [column] : []))
        const named = starts.filter((column, index) => (starts[index + 1] ?? shown.length) - column >= layout.monthRoom)

        return (
          <g key={band.y}>
            {named.map((column) => (
              <text key={column} x={band.x + column * pitch} y={band.y - 10} className="fill-muted font-mono text-[11px]">
                {month(shown[column][0].date)}
              </text>
            ))}
            {layout.weekdays
              ? NAMED_WEEKDAYS.map((weekday) => (
                  <text key={weekday} x={band.x - 10} y={band.y + weekday * pitch + cell / 2 + 4} textAnchor="end" className="fill-muted font-mono text-[11px]">
                    {format.dateTime(new Date(A_MONDAY + (weekday - 1) * DAY_MS), { weekday: 'short', timeZone: 'UTC' })}
                  </text>
                ))
              : null}
            {shown.map((week, column) => (
              // The year is printed week by week, left to right, each week laid down from the top: one sweep across both bands.
              <g key={week[0].date} data-week={week[0].date} {...step((first + column) * WEEK_BEATS, 'fall', PRINT_MS)}>
                {week.map((day) => drawDay(day, band.x + column * pitch, band.y + day.weekday * pitch))}
              </g>
            ))}
          </g>
        )
      })}

      {busiest
        ? layout.bands.map((band) => {
            // The busiest day stays framed, the way the day pointed at is: it is the day the corner names at rest.
            const column = weeks.findIndex((week) => week.some((day) => day.date === busiest.date))
            const first = Math.round(band.share[0] * weeks.length)
            const last = Math.round(band.share[1] * weeks.length)
            if (column < first || column >= last) return null
            return (
              <rect
                key={band.y}
                data-busiest-frame
                x={band.x + (column - first) * pitch - reach}
                y={band.y + busiest.weekday * pitch - reach}
                width={cell + reach * 2}
                height={cell + reach * 2}
                fill="none"
                className="stroke-fg"
                strokeWidth={1}
                pointerEvents="none"
                {...step(after + 4, 'mark')}
              />
            )
          })
        : null}

      <rect aria-hidden="true" data-cursor data-reach={reach} width={cell + reach * 2} height={cell + reach * 2} visibility="hidden" fill="none" className="stroke-fg" strokeWidth={1} pointerEvents="none" />

      <g {...step(after + 2)}>
        <text x={layout.legend.x} y={layout.legend.y + cell - 1} className="fill-muted font-mono text-[11px]">
          {t('less')}
        </text>
        {LEVELS.map((value, index) => (
          <use key={value} href={`#${level(value)}`} x={layout.legend.x + 40 + index * pitch} y={layout.legend.y} />
        ))}
        <text x={layout.legend.x + 40 + LEVELS.length * pitch + 6} y={layout.legend.y + cell - 1} className="fill-muted font-mono text-[11px]">
          {t('more')}
        </text>
      </g>

      {busiest ? (
        <text
          data-readout
          data-rest={rest}
          x={layout.readout.x}
          y={layout.readout.y}
          textAnchor={layout.id === 'narrow' ? 'start' : 'end'}
          className="fill-accent-ink font-mono text-[11px]"
          {...step(after + 5)}
        >
          {rest}
        </text>
      ) : null}
    </Drawing>
  )
}

/**
 * A year of work on GitHub as a calendar: a column per week, a row per
 * weekday, each day a square of orange dots whose density is how much was
 * done, from a light scatter to solid. The busiest day is a solid square, and
 * its count rests in the corner. The year is printed in, week by week, when
 * the figure arrives; pointing at a day frames it and gives its date and count.
 * From 80rem it spans the sheet, so a day has room for a full 8x8 Bayer screen.
 */
export function ActivityFigure({ number, activity }: { number: string; activity: Activity }) {
  const t = useTranslations('about.activity')

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <ActivityPointer>
        <Sheet>
          <ActivityDrawing layout={FULL} activity={activity} />
          <ActivityDrawing layout={WIDE} activity={activity} />
          <ActivityDrawing layout={NARROW} activity={activity} />
        </Sheet>
      </ActivityPointer>
    </FigureFrame>
  )
}
