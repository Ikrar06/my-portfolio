// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changeTheme, WIPE_STEPS, wipeCells } from '@/lib/theme/transition'

type Starter = (update: () => void) => { finished: Promise<void> }

const root = () => document.documentElement

function stubMotion(reduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query.includes('reduce'), media: query }))
}

function stubViewTransitions(starter: Starter) {
  Object.defineProperty(document, 'startViewTransition', { configurable: true, writable: true, value: starter })
}

// jsdom draws nothing: a canvas that answers with an empty picture is enough to carry the masks.
function stubCanvas() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => ({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: () => {} }) as never,
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => 'data:image/png;base64,AAAA')
}

beforeEach(stubCanvas)

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'startViewTransition')
  root().removeAttribute('data-theme-wipe')
  root().removeAttribute('style')
})

describe('wipeCells', () => {
  const grid = { columns: 40, rows: 24, origin: { x: 38, y: 1 } }
  const frames = Array.from({ length: WIPE_STEPS }, (_, step) => wipeCells(step + 1, grid))
  const shown = (cells: Uint8Array) => cells.reduce((sum, cell) => sum + cell, 0)

  it('has one cell for every place on the screen', () => {
    for (const cells of frames) expect(cells).toHaveLength(grid.columns * grid.rows)
  })

  it('uncovers more of the page at every step and all of it at the last', () => {
    const counts = frames.map(shown)
    for (let step = 1; step < counts.length; step += 1) expect(counts[step]).toBeGreaterThan(counts[step - 1])
    expect(counts.at(-1)).toBe(grid.columns * grid.rows)
  })

  it('never covers again what an earlier step uncovered', () => {
    frames.slice(1).forEach((cells, index) => {
      frames[index].forEach((cell, at) => {
        if (cell) expect(cells[at]).toBe(1)
      })
    })
  })

  it('grows from where the switch is: the near corner opens before the far one', () => {
    const early = frames[2]
    const near = early[grid.origin.y * grid.columns + grid.origin.x]
    const far = early[(grid.rows - 1) * grid.columns]
    expect(near).toBe(1)
    expect(far).toBe(0)
  })

  it('has a dithered edge, not a hard one: some cells at the same distance are open and some not', () => {
    const middle = frames[Math.floor(WIPE_STEPS / 2)]
    const ring = Array.from(middle).filter((_, at) => {
      const dx = (at % grid.columns) - grid.origin.x
      const dy = Math.floor(at / grid.columns) - grid.origin.y
      // Half way through the edge at this step: a band around the farthest corner's distance times 0.5.
      const reach = Math.hypot(grid.origin.x, grid.rows - 1 - grid.origin.y)
      const d = Math.hypot(dx, dy) / reach
      return d > 0.45 && d < 0.55
    })
    expect(new Set(ring).size).toBe(2)
  })
})

describe('changeTheme', () => {
  it('changes the theme at once where the browser has no view transitions', () => {
    stubMotion(false)
    const setTheme = vi.fn()
    changeTheme('light', setTheme)
    expect(setTheme).toHaveBeenCalledExactlyOnceWith('light')
    expect(root()).not.toHaveAttribute('data-theme-wipe')
  })

  it('changes the theme inside a view transition where the browser has them', async () => {
    stubMotion(false)
    const setTheme = vi.fn()
    let finish: () => void = () => {}
    const starter = vi.fn<Starter>((update) => {
      expect(setTheme).not.toHaveBeenCalled()
      update()
      return { finished: new Promise<void>((resolve) => (finish = resolve)) }
    })
    stubViewTransitions(starter)

    changeTheme('dark', setTheme)

    expect(starter).toHaveBeenCalledOnce()
    expect(setTheme).toHaveBeenCalledExactlyOnceWith('dark')
    expect(root()).toHaveAttribute('data-theme-wipe')
    expect(root().style.getPropertyValue('--wipe-1')).toMatch(/^url\("data:image\/png/)
    expect(root().style.getPropertyValue(`--wipe-${WIPE_STEPS}`)).toMatch(/^url\("data:image\/png/)

    finish()
    await vi.waitFor(() => expect(root()).not.toHaveAttribute('data-theme-wipe'))
    expect(root().style.getPropertyValue('--wipe-1')).toBe('')
  })

  it('changes the theme at once for a person who asked for less motion', () => {
    stubMotion(true)
    const setTheme = vi.fn()
    const starter = vi.fn<Starter>(() => ({ finished: Promise.resolve() }))
    stubViewTransitions(starter)
    changeTheme('light', setTheme)
    expect(starter).not.toHaveBeenCalled()
    expect(setTheme).toHaveBeenCalledExactlyOnceWith('light')
  })

  it('still changes the theme when the browser refuses to start a transition', () => {
    stubMotion(false)
    const setTheme = vi.fn()
    stubViewTransitions(() => {
      throw new DOMException('The document is hidden', 'InvalidStateError')
    })
    changeTheme('light', setTheme)
    expect(setTheme).toHaveBeenCalledExactlyOnceWith('light')
    expect(root()).not.toHaveAttribute('data-theme-wipe')
  })

  it('cleans up after a transition the browser skipped', async () => {
    stubMotion(false)
    const setTheme = vi.fn()
    stubViewTransitions((update) => {
      update()
      return { finished: Promise.reject(new DOMException('Skipped', 'AbortError')) }
    })
    changeTheme('light', setTheme)
    await vi.waitFor(() => expect(root()).not.toHaveAttribute('data-theme-wipe'))
    expect(setTheme).toHaveBeenCalledExactlyOnceWith('light')
  })

  it('keeps the wipe in place when a second change starts before the first has finished', async () => {
    stubMotion(false)
    const setTheme = vi.fn()
    const finishers: Array<() => void> = []
    stubViewTransitions((update) => {
      update()
      return { finished: new Promise<void>((resolve) => finishers.push(resolve)) }
    })
    changeTheme('light', setTheme)
    changeTheme('dark', setTheme)

    finishers[0]()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(root()).toHaveAttribute('data-theme-wipe')
    expect(root().style.getPropertyValue('--wipe-1')).not.toBe('')

    finishers[1]()
    await vi.waitFor(() => expect(root()).not.toHaveAttribute('data-theme-wipe'))
    expect(setTheme.mock.calls).toEqual([['light'], ['dark']])
  })

  it('leaves no unhandled rejection behind when the browser skips a transition', async () => {
    stubMotion(false)
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => unhandled.push(reason)
    process.on('unhandledRejection', onUnhandled)
    stubViewTransitions(((update: () => void) => {
      update()
      const skipped = () => Promise.reject(new DOMException('Transition was skipped', 'AbortError'))
      return { finished: skipped(), ready: skipped() }
    }) as never)
    changeTheme('light', vi.fn())
    await new Promise((resolve) => setTimeout(resolve, 20))
    process.off('unhandledRejection', onUnhandled)
    expect(unhandled).toEqual([])
  })
})

