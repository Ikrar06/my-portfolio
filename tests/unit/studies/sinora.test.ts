import { describe, expect, it } from 'vitest'
import { BALL_R, BARS, EDGE, GUTTER, HOMES, LANES, LINKS, MID, PARAGRAPHS, PLAYHEAD, ROWS, SHEET, TOUCHES, TURNS, VIEW, WAVE_W } from '@/components/scene/studies/sinora/layout'
import { asked, ballAt, barsAt, CONFIRMED, DROP, FLAGGED, HEARD, heardOf, LOOP, partsAt, PRESS, SLIDE, STILL, touched, written } from '@/components/scene/studies/sinora/story'
import { pointOn } from '@/lib/scene/curve'

const steps = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => Math.round((from + index * step) * 1000) / 1000)
const names = (t: number) => Object.keys(partsAt(t)).sort()

describe('the story of SINORA', () => {
  it('names the same parts at every moment', () => {
    const still = names(STILL)
    for (const t of [0, 0.4, 1.7, HEARD, HEARD + 0.3, FLAGGED, PRESS + 0.05, LOOP - 0.1]) expect(names(t)).toEqual(still)
  })

  it('is the same every time it is asked, and starts over where it ended', () => {
    expect(partsAt(5.55)).toEqual(partsAt(5.55))
    expect(partsAt(0)).toEqual(partsAt(LOOP))
    expect(partsAt(2.3 + LOOP)).toEqual(partsAt(2.3))
    expect(partsAt(0).stage.opacity).toBe(0)
    expect(partsAt(LOOP - 0.01).stage.opacity).toBeLessThan(0.05)
  })

  it('writes only opacities from 0 to 1, dashes from -1 to 1, and no broken numbers', () => {
    for (const t of steps(0, LOOP, 0.05)) {
      for (const part of Object.values(partsAt(t))) {
        expect(`${part.transform}${part.opacity}${part.dash}${part.d}`).not.toMatch(/NaN|Infinity/)
        if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
        if (part.dash !== undefined) expect(part.dash >= -1 && part.dash <= 1).toBe(true)
      }
    }
  })
})

describe('the recording', () => {
  it('is one wave until the ball has heard it, and then a line for each speaker', () => {
    const halfway = heardOf(16)
    for (const [index, bar] of barsAt(halfway).entries()) {
      if (index > 20) expect(bar.y, `bar ${index} is still to come`).toBe(MID)
    }
    for (const [index, bar] of barsAt(STILL).entries()) {
      expect(bar.y).toBeCloseTo(LANES[BARS[index].speaker])
      expect(bar.half).toBeLessThan(BARS[index].half)
    }
    // Three speakers, each heard, and one of them more than once.
    expect(new Set(TURNS.map((turn) => turn.speaker)).size).toBe(LANES.length)
    expect(TURNS.length).toBeGreaterThan(LANES.length)
  })

  it('keeps its lines apart: no bar of one speaker reaches into the line of the next', () => {
    const tallest = Math.max(...barsAt(STILL).map((bar) => bar.half))
    expect(tallest * 2 + WAVE_W).toBeLessThan(LANES[1] - LANES[0])
  })

  it('is seen whole at the end, clear of the edges where it fades', () => {
    const xs = barsAt(STILL).map((bar) => bar.x)
    expect(Math.min(...xs)).toBeGreaterThan(EDGE.from + EDGE.fade)
    expect(Math.max(...xs)).toBeLessThan(VIEW.w - EDGE.from - EDGE.fade)
  })

  it('carries the ball over its tips and never lets it touch one', () => {
    const cap = WAVE_W / 2
    for (const t of steps(0.4, HEARD, 0.01)) {
      const ball = ballAt(t)
      expect(ball.x).toBeCloseTo(PLAYHEAD, 0)
      for (const bar of barsAt(t)) {
        const nearest = Math.hypot(bar.x - ball.x, Math.max(0, bar.y - bar.half - ball.y))
        expect(nearest - BALL_R - cap, `at ${t}`).toBeGreaterThan(0.5)
      }
    }
  })

  it('carries the ball gently: over the wave as over hills, not from tip to tip', () => {
    const heights = steps(0.4, HEARD, 1 / 60).map((t) => ballAt(t).y)
    const falls = heights.slice(1).map((y, index) => y - heights[index])
    expect(Math.max(...falls.map(Math.abs))).toBeLessThan(2.4)
    const turns = falls.filter((fall, index) => index > 0 && Math.sign(fall) !== Math.sign(falls[index - 1])).length
    expect(turns).toBeLessThan(TURNS.length * 4)
  })

  it('moves the ball without a jerk, from the wave to the last paragraph', () => {
    const all = steps(0.3, STILL, 1 / 60).map(ballAt)
    const strides = all.slice(1).map((point, index) => Math.hypot(point.x - all[index].x, point.y - all[index].y))
    expect(Math.max(...strides)).toBeLessThan(14)
  })
})

describe('the transcript', () => {
  it('is typed while the turn is heard, one line to a turn', () => {
    expect(ROWS).toHaveLength(TURNS.length)
    TURNS.forEach((turn, row) => {
      expect(partsAt(heardOf(turn.from) - 0.1)[`row-${row}`].dash).toBe(1)
      expect(partsAt(heardOf(turn.to) + 0.1)[`row-${row}`].dash).toBe(0)
    })
  })
})

describe('the minutes', () => {
  it('are only begun once the whole recording is heard, one paragraph after another', () => {
    expect(DROP).toBeGreaterThanOrEqual(HEARD)
    PARAGRAPHS.forEach((_, index) => {
      expect(written(index)).toBeGreaterThan(index === 0 ? DROP : written(index - 1))
      expect(partsAt(written(index) - 0.05)[`line-${index}-0`].dash).toBe(1)
      expect(partsAt(STILL)[`line-${index}-1`].dash).toBe(0)
    })
  })

  it('tie a paragraph to its quote, which lights only when the ball has reached it', () => {
    LINKS.forEach((_, link) => {
      expect(partsAt(touched(link) - 0.03)[`quote-${link}`].opacity).toBe(0)
      expect(partsAt(touched(link) + 0.6)[`quote-${link}`]).toMatchObject({ dash: 0, opacity: 1 })
      expect(partsAt(STILL)[`link-${link}`].dash).toBe(0)
    })
  })

  it('leave the last paragraph without a quote: it is flagged, and stays so until a person confirms it', () => {
    expect(LINKS).toHaveLength(PARAGRAPHS.length - 1)
    expect(partsAt(FLAGGED - 0.05).flag.opacity).toBe(0)
    const waiting = partsAt(PRESS - 0.02)
    expect(waiting.flag.opacity).toBe(1)
    expect(waiting.ask.opacity).toBe(1)
    expect(waiting.confirmed.opacity).toBe(0)
    expect(waiting.sure.opacity).toBe(0)
    expect(asked).toBeLessThan(PRESS)
    const after = partsAt(STILL)
    expect(after.flag.opacity).toBe(0)
    expect(after.ask.opacity).toBe(0)
    expect(after.confirmed.opacity).toBe(1)
    expect(after.sure.opacity).toBe(1)
    expect(after.pointer.opacity).toBe(0)
    expect(CONFIRMED).toBeGreaterThan(PRESS)
  })
})

describe('the room each thing has', () => {
  it('keeps the ball in the gutter between the transcript and the minutes once it has dropped', () => {
    for (const home of HOMES) {
      expect(home.x - BALL_R).toBeGreaterThan(GUTTER.from)
      expect(home.x + BALL_R).toBeLessThan(SHEET.x)
    }
    for (const t of steps(DROP + 0.42, STILL, 0.02)) expect(ballAt(t).x + BALL_R, `at ${t}`).toBeLessThan(SHEET.x)
  })

  it('lets the ball touch a line of the transcript and never lie on one', () => {
    for (const t of steps(DROP + 0.42, STILL, 0.02)) {
      const ball = ballAt(t)
      for (const row of ROWS) {
        const near = { x: Math.min(Math.max(ball.x, row.x), row.to), y: row.y }
        expect(Math.hypot(ball.x - near.x, ball.y - near.y), `at ${t}`).toBeGreaterThan(BALL_R + 6)
      }
    }
    TOUCHES.forEach((touch, link) => expect(touch.y).toBeCloseTo(ROWS[LINKS[link].row].y, 0))
  })

  it('drops the ball past the recording before the recording comes back over the middle', () => {
    const lanes = Math.max(...LANES) + 14
    for (const t of steps(DROP, SLIDE.from + SLIDE.lasts, 0.02)) {
      const ball = ballAt(t)
      if (ball.y - BALL_R > lanes) continue
      for (const bar of barsAt(t)) expect(bar.x, `at ${t}`).toBeLessThan(ball.x - BALL_R - 3)
    }
  })

  it('draws the ties apart from each other and from where the ball comes to rest', () => {
    const rest = ballAt(STILL)
    const [first, second] = LINKS.map(({ curve }) => steps(0, 1, 0.02).map((share) => pointOn(curve, share)))
    for (const point of second) expect(Math.hypot(point.x - rest.x, point.y - rest.y)).toBeGreaterThan(BALL_R + 4)
    expect(Math.max(...first.map((point) => point.y))).toBeLessThan(Math.min(...second.map((point) => point.y)))
  })
})
