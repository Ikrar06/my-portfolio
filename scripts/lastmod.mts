/**
 * Writes content/lastmod.json: the day each page last changed, read from git.
 * The sitemap reads this file because a Vercel build has no git history.
 *
 * Run after committing a content change, then commit the file:
 *   npm run lastmod
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

const ROOT = process.cwd()
const SECTIONS = { projects: 'project', design: 'design' } as const
const LOCALES = ['en', 'id'] as const
/** What the home page is built from: any of these changing changes it. */
const HOME_SOURCES = ['app', 'components', 'messages', 'styles', 'content/en', 'content/id']

/** Day of the newest commit touching any of the paths, or null if none has. */
function lastDay(paths: string[]): string | null {
  const present = paths.filter((p) => fs.existsSync(path.join(ROOT, p)))
  if (present.length === 0) return null
  const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...present], { cwd: ROOT, encoding: 'utf8' }).trim()
  return out || null
}

function newest(days: Array<string | null>): string {
  const known = days.filter((d): d is string => d !== null).sort()
  const last = known.at(-1)
  if (!last) throw new Error('No git history found for these pages. Commit them first, then run this again.')
  return last
}

const pages: Record<string, string> = {}
const messages = LOCALES.map((l) => `messages/${l}.json`)

for (const [kind, section] of Object.entries(SECTIONS)) {
  const dir = path.join(ROOT, 'content/en', kind)
  const days: string[] = []
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.mdx')).sort()) {
    const slug = String(matter(fs.readFileSync(path.join(dir, file), 'utf8')).data.slug ?? '')
    if (!slug) throw new Error(`content/en/${kind}/${file} has no slug.`)
    const day = newest([lastDay(LOCALES.map((l) => `content/${l}/${kind}/${file}`))])
    pages[`/${section}/${slug}`] = day
    days.push(day)
  }
  pages[`/${section}`] = newest([...days, lastDay(messages)])
}
pages['/'] = newest([lastDay(HOME_SOURCES)])

const sorted = Object.fromEntries(Object.entries(pages).sort(([a], [b]) => a.localeCompare(b)))
fs.writeFileSync(path.join(ROOT, 'content/lastmod.json'), `${JSON.stringify({ pages: sorted }, null, 2)}\n`)
console.log(`content/lastmod.json: ${Object.keys(sorted).length} pages`)
