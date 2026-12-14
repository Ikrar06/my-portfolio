import { describe, expect, it } from 'vitest'
import { layoutFlow } from '@/components/case-study/flow/layout'
import { parseFlow } from '@/components/case-study/flow/parse-flow'

const RESTAURANT = 'PENDING → CONFIRMED → PREPARING → READY → COMPLETED\n    ↓\nCANCELLED\n'
const UPLOAD = 'Upload\n  ↓\nParse → batch\n  ↓\nInsert\n  ↓\nReview → confirm → charts\n'

describe('layoutFlow', () => {
  it('shares the columns of a wide flow so every line fills them, a lone step centred across all of them', () => {
    const layout = layoutFlow(parseFlow(UPLOAD)!)
    expect(layout.columns).toBe(6)
    expect(layout.steps.map((step) => [step.row, step.column, step.span])).toEqual([
      [1, 1, 6],
      [2, 1, 3],
      [2, 4, 3],
      [3, 1, 6],
      [4, 1, 2],
      [4, 3, 2],
      [4, 5, 2],
    ])
    expect(layout.steps.map((step) => step.lone)).toEqual([true, false, false, true, false, false, false])
  })

  it('measures how far a join reaches sideways, in the columns of the step it enters', () => {
    const layout = layoutFlow(parseFlow(UPLOAD)!)
    // Upload (centre 3) to Parse (centre 1.5), in Parse's span of 3 columns.
    expect(layout.steps[1].join).toEqual({ reach: 1.5 / 3, branch: false })
    // batch (centre 4.5) to Insert (centre 3), in Insert's span of 6.
    expect(layout.steps[3].join).toEqual({ reach: 1.5 / 6, branch: false })
    expect(layout.steps[0].join).toBeNull()
  })

  it('sets a branch under the step it leaves, reaching straight down, and gives it a rail for the narrow layout', () => {
    const layout = layoutFlow(parseFlow(RESTAURANT)!)
    expect(layout.columns).toBe(5)
    const cancelled = layout.steps[5]
    expect([cancelled.row, cancelled.column, cancelled.span, cancelled.lone]).toEqual([2, 1, 1, false])
    expect(cancelled.join).toEqual({ reach: 0, branch: true })
    expect(layout.rails).toEqual([{ from: 1, to: 6, slot: 9 }])
  })

  it('builds the flow in reading order and runs the marker along the main way only', () => {
    const layout = layoutFlow(parseFlow(RESTAURANT)!)
    // Each node, then the line out of it; the branch is drawn last.
    expect(layout.steps.map((step) => step.slot)).toEqual([0, 2, 4, 6, 8, 10])
    expect(layout.steps.map((step) => step.next?.slot ?? null)).toEqual([1, 3, 5, 7, null, null])
    expect(layout.steps.map((step) => step.next?.run ?? null)).toEqual([0, 1, 2, 3, null, null])
    expect(layout.steps[5].joinSlot).toBe(9)
    expect(layout.slots).toBe(11)
    expect(layout.runs).toBe(4)
  })

  it('runs the marker through joins that carry the way on', () => {
    const layout = layoutFlow(parseFlow(UPLOAD)!)
    expect(layout.steps.map((step) => step.joinRun)).toEqual([null, 0, null, 2, 3, null, null])
    expect(layout.runs).toBe(6)
  })

  it('falls back to one column per step when the lines would need too many shared columns', () => {
    const flow = parseFlow('a → b → c → d\n↓\ne → f → g → h → i\n↓\nj → k → l\n')!
    const layout = layoutFlow(flow)
    expect(layout.columns).toBe(5)
    expect(layout.steps.every((step) => step.span === 1)).toBe(true)
  })
})
