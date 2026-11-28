// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { changeTheme, WIPE_STEPS, wipeMasks } from '@/lib/theme/transition'

type Starter = (update: () => void) => { finished: Promise<void> }

const root = () => document.documentElement
const rects = (mask: string) => decodeURIComponent(mask).match(/<rect [^>]*>/g) ?? []

function stubMotion(reduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query.includes('reduce'), media: query }))
}

function stubViewTransitions(starter: Starter) {
  Object.defineProperty(document, 'startViewTransition', { configurable: true, writable: true, value: starter })
}

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'startViewTransition')
  root().removeAttribute('data-theme-wipe')
  root().removeAttribute('style')
})

describe('wipeMasks', () => {
  const masks = wipeMasks()

  it('has one mask image per held step', () => {
    expect(masks).toHaveLength(WIPE_STEPS)
    for (const mask of masks) expect(mask).toMatch(/^url\("data:image\/svg\+xml,/)
  })

  it('uncovers more of the page at every step and all of it at the last', () => {
    const counts = masks.map((mask) => rects(mask).length)
    expect(counts).toEqual([...counts].sort((a, b) => a - b))
    expect(new Set(counts).size).toBe(WIPE_STEPS)
    expect(counts.at(-1)).toBe(16)
  })

  it('never covers again what an earlier step uncovered', () => {
    masks.slice(1).forEach((mask, index) => {
      const now = new Set(rects(mask))
      for (const cell of rects(masks[index])) expect(now.has(cell)).toBe(true)
    })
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
    expect(root().style.getPropertyValue('--wipe-1')).toBe(wipeMasks()[0])
    expect(root().style.getPropertyValue(`--wipe-${WIPE_STEPS}`)).toBe(wipeMasks().at(-1))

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

