import { z } from 'zod'

const ENDPOINT = 'https://api.github.com/graphql'
const ONE_DAY = 86_400
const TIME_LIMIT = 8_000

/** The past year of the token's owner: the calendar and how many repositories it touched. */
const QUERY = `{
  viewer {
    contributionsCollection {
      totalRepositoriesWithContributedCommits
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date weekday contributionCount contributionLevel } }
      }
    }
  }
}`

const LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'] as const

const replySchema = z.object({
  data: z.object({
    viewer: z.object({
      contributionsCollection: z.object({
        totalRepositoriesWithContributedCommits: z.number().int().nonnegative(),
        contributionCalendar: z.object({
          totalContributions: z.number().int().nonnegative(),
          weeks: z
            .array(
              z.object({
                contributionDays: z.array(
                  z.object({
                    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
                    weekday: z.number().int().min(0).max(6),
                    contributionCount: z.number().int().nonnegative(),
                    contributionLevel: z.enum(LEVELS),
                  }),
                ),
              }),
            )
            .min(1),
        }),
      }),
    }),
  }),
})

export type ActivityLevel = 0 | 1 | 2 | 3 | 4

export type ActivityDay = {
  /** ISO date, for example "2026-02-04". */
  date: string
  /** 0 is Sunday. */
  weekday: number
  count: number
  /** GitHub's own quartile for the day: 0 is no work, 4 the busiest quarter. */
  level: ActivityLevel
}

export type Activity = {
  total: number
  activeDays: number
  repositories: number
  from: string
  to: string
  /** Oldest week first; the first and last week may be partial. */
  weeks: ActivityDay[][]
  /** The day with the most contributions, or null in a year with none. */
  busiest: ActivityDay | null
}

/** Turns GitHub's reply into what the figure draws. Throws when the reply is not the shape that was asked for. */
export function parseActivity(reply: unknown): Activity {
  const collection = replySchema.parse(reply).data.viewer.contributionsCollection
  const weeks = collection.contributionCalendar.weeks
    .map((week) =>
      week.contributionDays.map((day) => ({
        date: day.date,
        weekday: day.weekday,
        count: day.contributionCount,
        level: LEVELS.indexOf(day.contributionLevel) as ActivityLevel,
      })),
    )
    .filter((week) => week.length > 0)
  const days = weeks.flat()
  if (days.length === 0) throw new Error('The contribution calendar has no days')
  const busiest = days.reduce((most, day) => (day.count > most.count ? day : most))

  return {
    total: collection.contributionCalendar.totalContributions,
    activeDays: days.filter((day) => day.count > 0).length,
    repositories: collection.totalRepositoriesWithContributedCommits,
    from: days[0].date,
    to: days[days.length - 1].date,
    weeks,
    busiest: busiest.count > 0 ? busiest : null,
  }
}

type Environment = Record<string, string | undefined>

/**
 * A year of GitHub activity, asked for on the server and kept for a day.
 * Without a token, or when GitHub cannot be reached or answers something else,
 * there is no activity to show: the page leaves the figure out rather than
 * fail. The reason is logged; the token never is.
 */
export async function getActivity(env: Environment = process.env, fetcher: typeof fetch = fetch): Promise<Activity | null> {
  const token = env.GITHUB_TOKEN?.trim()
  if (!token) return null

  try {
    const response = await fetcher(ENDPOINT, {
      method: 'POST',
      headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'portfolio' },
      body: JSON.stringify({ query: QUERY }),
      signal: AbortSignal.timeout(TIME_LIMIT),
      next: { revalidate: ONE_DAY },
    })
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
    return parseActivity(await response.json())
  } catch (error) {
    console.error('GitHub activity is not shown:', error instanceof Error ? error.message : 'unknown error')
    return null
  }
}
