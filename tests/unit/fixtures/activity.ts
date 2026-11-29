/** A reply in the shape of GitHub's GraphQL API: three weeks, the first and last of them partial. */
const LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'] as const

const day = (date: string, weekday: number, count: number, level: number) => ({ date, weekday, contributionCount: count, contributionLevel: LEVELS[level] })

export const reply = () => ({
  data: {
    viewer: {
      contributionsCollection: {
        totalRepositoriesWithContributedCommits: 39,
        contributionCalendar: {
          totalContributions: 31,
          weeks: [
            { contributionDays: [day('2026-01-30', 5, 0, 0), day('2026-01-31', 6, 2, 1)] },
            {
              contributionDays: [
                day('2026-02-01', 0, 0, 0),
                day('2026-02-02', 1, 4, 2),
                day('2026-02-03', 2, 0, 0),
                day('2026-02-04', 3, 19, 4),
                day('2026-02-05', 4, 0, 0),
                day('2026-02-06', 5, 6, 3),
                day('2026-02-07', 6, 0, 0),
              ],
            },
            { contributionDays: [day('2026-02-08', 0, 0, 0), day('2026-02-09', 1, 0, 0)] },
          ],
        },
      },
    },
  },
})
