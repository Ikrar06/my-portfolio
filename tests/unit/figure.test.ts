import { describe, expect, it } from 'vitest'
import { countedOf } from '@/lib/content/figure'
import { getAllProjects } from '@/lib/projects'

describe('countedOf', () => {
  it.each([
    ['92.61% intent classification accuracy on 2,800 test samples', '92.61%', 'intent classification accuracy on 2,800 test samples'],
    ['14,000 balanced training samples', '14,000', 'balanced training samples'],
    ['4 modules: OPEX monitoring, cash advance', '4', 'modules: OPEX monitoring, cash advance'],
    ['24/7 cloud deployment (Railway + Vercel)', '24/7', 'cloud deployment (Railway + Vercel)'],
    ['30+ endpoints', '30+', 'endpoints'],
    ['21.3M requests', '21.3M', 'requests'],
    ['12-44x higher violation rates', '12-44x', 'higher violation rates'],
  ])('splits "%s" into its figure and what it counts', (line, figure, counts) => {
    expect(countedOf(line)).toEqual({ figure, counts })
  })

  it.each(['14-stage stateful dialog management', 'Next.js 16 + Express monorepo', 'CSV, Excel and PDF exports', '3D tilt on hover', ''])(
    'leaves "%s" whole, since it does not open with a figure',
    (line) => expect(countedOf(line)).toBeNull(),
  )

  it('never changes a word of any study: the two parts joined are the line again', async () => {
    const lines = (await Promise.all((['en', 'id'] as const).map((locale) => getAllProjects(locale)))).flat().flatMap((project) => project.metrics)
    expect(lines.length).toBeGreaterThan(20)
    for (const line of lines) {
      const counted = countedOf(line)
      if (counted) expect(`${counted.figure} ${counted.counts}`, line).toBe(line.trim().replace(/\s+/, ' '))
    }
  })
})
