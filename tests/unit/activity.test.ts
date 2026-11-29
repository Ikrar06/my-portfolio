import { afterEach, describe, expect, it, vi } from 'vitest'
import { getActivity, parseActivity } from '@/lib/github/activity'
import { reply } from './fixtures/activity'

const answer = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }))

afterEach(() => vi.restoreAllMocks())

describe('reading a year of GitHub activity', () => {
  it('keeps what the figure draws: every day with its weekday, count and level, and the totals', () => {
    const activity = parseActivity(reply())
    expect(activity).toMatchObject({ total: 31, activeDays: 4, repositories: 39, from: '2026-01-30', to: '2026-02-09' })
    expect(activity.weeks.map((week) => week.length)).toEqual([2, 7, 2])
    expect(activity.weeks[1][3]).toEqual({ date: '2026-02-04', weekday: 3, count: 19, level: 4 })
    expect(activity.busiest).toEqual({ date: '2026-02-04', weekday: 3, count: 19, level: 4 })
  })

  it('refuses a reply that is not the shape it asked for', () => {
    expect(() => parseActivity({ data: { viewer: null } })).toThrow()
    expect(() => parseActivity({ errors: [{ message: 'Bad credentials' }] })).toThrow()
  })

  it('has no busiest day in a year with no work at all', () => {
    const empty = reply()
    for (const week of empty.data.viewer.contributionsCollection.contributionCalendar.weeks) for (const day of week.contributionDays) Object.assign(day, { contributionCount: 0, contributionLevel: 'NONE' })
    expect(parseActivity(empty).busiest).toBeNull()
  })
})

describe('asking GitHub', () => {
  it('asks nothing and shows nothing when no token is set', async () => {
    const fetcher = answer(reply())
    expect(await getActivity({}, fetcher)).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('sends the token as a bearer credential, to GitHub only, and caches the answer for a day', async () => {
    const fetcher = answer(reply())
    const activity = await getActivity({ GITHUB_TOKEN: 'secret-token' }, fetcher)
    expect(activity?.total).toBe(31)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit & { next?: { revalidate?: number } }]
    expect(url).toBe('https://api.github.com/graphql')
    expect(new Headers(init.headers).get('authorization')).toBe('bearer secret-token')
    expect(init.next?.revalidate).toBe(86_400)
  })

  it.each([
    ['GitHub refuses the token', () => answer({ message: 'Bad credentials' }, 401)],
    ['the reply has the wrong shape', () => answer({ data: {} })],
    ['the network fails', () => vi.fn(async () => Promise.reject(new Error('offline')))],
  ])('shows nothing, and says why in the log without the token, when %s', async (_, make) => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await getActivity({ GITHUB_TOKEN: 'secret-token' }, make() as unknown as typeof fetch)).toBeNull()
    expect(logged).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(logged.mock.calls)).not.toContain('secret-token')
  })
})
