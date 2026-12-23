import { describe, expect, it } from 'vitest'
import { layoutTrack, midColumns, wideColumns } from '@/components/case-study/flow/layout'
import { parseFlow } from '@/components/case-study/flow/parse-flow'

const RESTAURANT = 'PENDING → CONFIRMED → PREPARING → READY → COMPLETED\n    ↓\nCANCELLED\n'
const UPLOAD = 'Upload\n  ↓\nParse → batch\n  ↓\nInsert\n  ↓\nReview → confirm → charts\n'

const track = (text: string) => layoutTrack(parseFlow(text)!)!
const words = (text: string) => track(text).stops.map((stop) => stop.step.items.join(', '))

describe('the columns of a flow', () => {
  it('never leaves one step alone on the last line of a laptop', () => {
    for (let count = 2; count <= 15; count += 1) {
      const columns = wideColumns(count)
      expect(columns, `${count}`).toBeLessThanOrEqual(5)
      if (count > columns) expect(count % columns, `${count} in ${columns}`).not.toBe(1)
    }
  })

  it('gives a tablet three, and four only where three would leave one step alone', () => {
    expect([2, 3, 4, 5, 6, 7, 8, 9, 10].map(midColumns)).toEqual([2, 3, 2, 3, 3, 4, 3, 3, 4])
  })
})

describe('layoutTrack', () => {
  it('sets the steps of every line of the text on one track, in the order they were written', () => {
    expect(words(UPLOAD)).toEqual(['Upload', 'Parse', 'batch', 'Insert', 'Review', 'confirm', 'charts'])
    expect(track(UPLOAD)).toMatchObject({ wide: 4, mid: 4 })
  })

  it('says on which line of the drawing a stop stands and where the track leaves and enters the panel', () => {
    const { stops } = track(UPLOAD)
    expect(stops.map((stop) => stop.wide.line)).toEqual([0, 0, 0, 0, 1, 1, 1])
    expect(stops.map((stop) => stop.wide.leaves)).toEqual([false, false, false, true, false, false, false])
    expect(stops.map((stop) => stop.wide.enters)).toEqual([false, false, false, false, true, false, false])
  })

  it('ends at the last stop: the track does not leave the panel after it, even at the end of a line', () => {
    const { stops } = track('a → b → c → d\n↓\ne → f → g → h\n')
    expect(stops[3].wide.leaves).toBe(true)
    expect(stops[7].wide).toEqual({ line: 1, leaves: false, enters: false, roomy: false })
  })

  it('keeps room above the track only on the line that has a siding', () => {
    const { stops } = track(RESTAURANT)
    expect(stops.map((stop) => stop.wide.roomy)).toEqual([true, true, true, true, true])
    expect(stops.map((stop) => stop.mid.roomy)).toEqual([true, true, true, false, false])
    expect(track(UPLOAD).stops.some((stop) => stop.wide.roomy || stop.mid.roomy)).toBe(false)
  })

  it('takes a branch off the track and hangs it on the stop it leaves', () => {
    const { stops } = track(RESTAURANT)
    expect(stops).toHaveLength(5)
    expect(stops[0].siding.map((step) => step.items[0])).toEqual(['CANCELLED'])
    expect(stops.slice(1).every((stop) => stop.siding.length === 0)).toBe(true)
  })

  it('keeps the lines after a branch on the branch', () => {
    const { stops } = track('A → B\n↓\nC → D\n    ↓\nE\n')
    expect(stops.map((stop) => stop.step.items[0])).toEqual(['A', 'B'])
    expect(stops[0].siding.map((step) => step.items[0])).toEqual(['C', 'D', 'E'])
  })

  it('does not draw what it cannot draw truly: a fork on a branch', () => {
    expect(layoutTrack(parseFlow('A → B\n↓\nC → D\n↓\nE\n')!)).toBeNull()
  })
})
