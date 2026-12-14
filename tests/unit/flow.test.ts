import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseFlow, type Flow } from '@/components/case-study/flow/parse-flow'

const ROOT = path.resolve(import.meta.dirname, '../..')

/** The fenced blocks without a language in one study, as written. */
function bareFences(locale: string, file: string): string[] {
  const source = fs.readFileSync(path.join(ROOT, 'content', locale, 'projects', file), 'utf8')
  return [...source.matchAll(/^```\n([\s\S]*?)^```$/gm)].map((match) => match[1])
}

const labels = (flow: Flow) => flow.steps.map((step) => step.items.join(' | '))

describe('parseFlow', () => {
  it('reads the upload flow of the OPEX dashboard: rows, steps, and an arrow inside brackets kept in its step', () => {
    const [block] = bareFences('en', 'iconnet-opex-dashboard.mdx')
    const flow = parseFlow(block)!
    expect(labels(flow)).toEqual([
      'Upload .xlsx / .csv (superadmin)',
      'Parse headers',
      'create upload batch (status: pending)',
      'Bulk insert rows, enrich each row from master data (e.g. employee ID → section)',
      'Review',
      'confirm (status: confirmed)',
      'data appears in charts and exports',
    ])
    expect(flow.rows).toEqual([[0], [1, 2], [3], [4, 5, 6]])
    expect(flow.joins).toEqual([
      { from: 0, to: 1, branch: false },
      { from: 2, to: 3, branch: false },
      { from: 3, to: 4, branch: false },
    ])
  })

  it('reads the order states of the restaurant API, with CANCELLED branching from the state the arrow stands under', () => {
    const [block] = bareFences('en', 'restaurant-api.mdx')
    const flow = parseFlow(block)!
    expect(labels(flow)).toEqual(['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'])
    expect(flow.rows).toEqual([[0, 1, 2, 3, 4], [5]])
    expect(flow.joins).toEqual([{ from: 0, to: 5, branch: true }])
  })

  it('splits a line joined by a middle dot into items of one step, and never keeps the dot', () => {
    const [block] = bareFences('en', 'cirebon-kuring-cafe.mdx')
    const flow = parseFlow(block)!
    expect(flow.rows).toEqual([[0, 1, 2], [3], [4, 5, 6, 7], [8]])
    expect(flow.steps[8].items).toEqual(['Ingredients auto-deducted', 'Receipt printed', 'Customer can rate'])
    expect(flow.joins.map((join) => [join.from, join.to])).toEqual([
      [2, 3],
      [3, 4],
      [7, 8],
    ])
    expect(JSON.stringify(flow)).not.toContain('·')
  })

  it('continues a flow of written steps from the last step of a row, wherever the arrow stands', () => {
    const flow = parseFlow('First step → second step\n  ↓\nThird step\n')!
    expect(flow.joins).toEqual([{ from: 1, to: 2, branch: false }])
  })

  it('reads every bare fenced block of every study in both languages as a flow', () => {
    for (const locale of ['en', 'id']) {
      const dir = path.join(ROOT, 'content', locale, 'projects')
      for (const file of fs.readdirSync(dir)) {
        for (const block of bareFences(locale, file)) {
          const flow = parseFlow(block)
          expect(flow, `${locale}/${file}`).not.toBeNull()
          expect(JSON.stringify(flow)).not.toContain('·')
        }
      }
    }
  })

  it('gives the Indonesian flows the same shape as the English ones', () => {
    for (const file of ['iconnet-opex-dashboard.mdx', 'restaurant-api.mdx', 'cirebon-kuring-cafe.mdx']) {
      const [en] = bareFences('en', file)
      const [id] = bareFences('id', file)
      const a = parseFlow(en)!
      const b = parseFlow(id)!
      expect(b.rows, file).toEqual(a.rows)
      expect(b.joins, file).toEqual(a.joins)
    }
  })

  it('leaves real code alone', () => {
    expect(parseFlow('const total = items.reduce((sum, item) => sum + item.price, 0)\nconsole.info(total)\n')).toBeNull()
    expect(parseFlow('npm install\nnpm run dev\n')).toBeNull()
    expect(parseFlow('just one line of text\n')).toBeNull()
    expect(parseFlow('')).toBeNull()
  })

  it('refuses text that only looks like a flow: a dangling arrow, two arrows in a row, an empty step', () => {
    expect(parseFlow('A → B\n↓\n')).toBeNull()
    expect(parseFlow('↓\nA → B\n')).toBeNull()
    expect(parseFlow('A\n↓\n↓\nB\n')).toBeNull()
    expect(parseFlow('A →  → B\n')).toBeNull()
    expect(parseFlow('A → B\nC → D\n')).toBeNull()
  })
})
