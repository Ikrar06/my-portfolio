import type { CSSProperties } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { ActivityPointer } from '@/components/figure/activity-pointer'
import { SceneHold } from '@/components/scene/scene-hold'
import type { Activity, ActivityLevel } from '@/lib/github/activity'

/** The calendar never shows more than a year of weeks, whatever GitHub sends. */
export const MAX_WEEKS = 53
const LEVELS: readonly ActivityLevel[] = [0, 1, 2, 3, 4]
/** Monday, Wednesday and Friday name their rows; 2024-01-01 was a Monday. */
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const
const NAMED_WEEKDAYS = [1, 3, 5] as const
const A_MONDAY = Date.UTC(2024, 0, 1)
const DAY_MS = 86_400_000
/** Weeks a month's name needs before the next one is named. */
const MONTH_ROOM = 3

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

/**
 * A year of work on GitHub as a calendar : a column per week, a row
 * per weekday, each day a plain rounded cell in one of five steps from empty
 * to the full accent. The busiest day is ringed and its count rests under
 * the calendar; pointing at a day rings it and gives its date and count.
 * Each week is a part of the scene that plays over it
 * (components/scene/activity-story.ts): the weeks fill in as a wave, then a
 * light walks across them.
 */
export function ActivityCalendar({ activity }: { activity: Activity }) {
  const t = useTranslations('about.activity')
  const format = useFormatter()
  const weeks = activity.weeks.slice(-MAX_WEEKS)
  const short = (iso: string) => format.dateTime(asDate(iso), { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const busiest = activity.busiest
  const rest = busiest ? t('busiest', { count: busiest.count, date: short(busiest.date) }) : ''
  // A month is named over the first week that starts in it, when there is room before the next one.
  const starts = weeks.flatMap((week, column) => (column > 0 && week[0].date.slice(0, 7) !== weeks[column - 1][0].date.slice(0, 7) ? [column] : []))
  const named = new Set(starts.filter((column, index) => (starts[index + 1] ?? weeks.length) - column >= MONTH_ROOM))

  return (
    <figure aria-labelledby="activity-caption" className="activity">
      <ActivityPointer>
        <div
          role="img"
          aria-label={t('alt', { total: activity.total, activeDays: activity.activeDays, repositories: activity.repositories })}
          className="activity-sheet"
        >
          <div aria-hidden="true" className="activity-weekdays">
            {NAMED_WEEKDAYS.map((weekday) => (
              <span key={weekday} style={{ '--row': weekday } as CSSProperties}>
                {format.dateTime(new Date(A_MONDAY + (weekday - 1) * DAY_MS), { weekday: 'short', timeZone: 'UTC' })}
              </span>
            ))}
          </div>
          <div className="activity-grid" style={{ '--weeks': weeks.length, '--half': Math.ceil(weeks.length / 2) } as CSSProperties}>
            {weeks.map((week, column) => (
              <div key={week[0].date} className="activity-col">
                {named.has(column) ? (
                  <span aria-hidden="true" className="activity-month">
                    {format.dateTime(asDate(week[0].date), { month: 'short', timeZone: 'UTC' })}
                  </span>
                ) : null}
                <div data-part={`week-${column}`} data-week={week[0].date} className="activity-week">
                  {WEEKDAYS.map((weekday) => {
                    const day = week.find((one) => one.weekday === weekday)
                    // The first and the last week are not whole: the days they lack keep their room.
                    return day ? (
                      <span
                        key={weekday}
                        data-day={day.date}
                        data-level={day.level}
                        data-label={t('day', { date: short(day.date), count: day.count })}
                        data-busiest={busiest && day.date === busiest.date ? '' : undefined}
                        className="activity-day"
                      />
                    ) : (
                      <span key={weekday} className="activity-day" />
                    )
                  })}
                  <span data-part={`glow-${column}`} className="activity-glow" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="activity-foot">
          <p aria-hidden="true" className="activity-legend">
            <span>{t('less')}</span>
            {LEVELS.map((level) => (
              <span key={level} data-level={level} className="activity-day" />
            ))}
            <span>{t('more')}</span>
          </p>
          {busiest ? (
            <p data-readout data-rest={rest} className="activity-readout">
              {rest}
            </p>
          ) : null}
        </div>
      </ActivityPointer>
      <figcaption className="figure-foot">
        <span id="activity-caption" className="font-mono text-data text-muted">
          {t('caption')}
        </span>
        <SceneHold name={t('caption')} />
      </figcaption>
    </figure>
  )
}
