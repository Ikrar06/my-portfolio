// @vitest-environment jsdom
import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ENTER_RATIO, PlayedFigure } from '@/components/figure/played-figure'

type Report = (ratio: number) => void

/** Stands in for the browser's observer; `report` plays the part of scrolling. */
function stubObserver() {
  const state = { observed: 0, disconnected: 0, thresholds: [] as number[], report: (() => {}) as Report }
  class FakeObserver {
    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      state.thresholds = [options?.threshold ?? 0].flat()
      state.report = (ratio) =>
        act(() => callback([{ intersectionRatio: ratio, isIntersecting: ratio > 0 } as IntersectionObserverEntry], this as unknown as IntersectionObserver))
    }
    observe() {
      state.observed += 1
    }
    disconnect() {
      state.disconnected += 1
    }
  }
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  return state
}

const stubMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query.includes('reduce'), media: query }))

const renderFigure = () => {
  const { container } = render(
    <PlayedFigure className="extra">
      <p>drawing</p>
    </PlayedFigure>,
  )
  return container.querySelector('figure') as HTMLElement
}

afterEach(() => vi.unstubAllGlobals())

describe('PlayedFigure', () => {
  it('is a complete figure wherever the browser cannot watch it', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const figure = renderFigure()
    expect(figure).toHaveAttribute('data-play', 'shown')
    expect(figure).toHaveClass('drawn-figure', 'extra')
    expect(figure).toHaveTextContent('drawing')
  })

  it('waits while it is out of sight, then plays once when enough of it is on screen', () => {
    stubMotion(false)
    const observer = stubObserver()
    const figure = renderFigure()
    expect(observer.thresholds).toContain(ENTER_RATIO)

    observer.report(0)
    expect(figure).toHaveAttribute('data-play', 'armed')
    observer.report(ENTER_RATIO / 2)
    expect(figure).toHaveAttribute('data-play', 'armed')
    observer.report(ENTER_RATIO)
    expect(figure).toHaveAttribute('data-play', 'entered')
    expect(observer.disconnected).toBeGreaterThanOrEqual(1)
  })

  it('never blanks a figure that is already on screen when the page loads', () => {
    stubMotion(false)
    const observer = stubObserver()
    const figure = renderFigure()
    observer.report(0.1)
    expect(figure).toHaveAttribute('data-play', 'shown')
    expect(observer.disconnected).toBeGreaterThanOrEqual(1)
    observer.report(0)
    expect(figure).toHaveAttribute('data-play', 'shown')
  })

  it('stays complete and unwatched for a person who asked for less motion', () => {
    stubMotion(true)
    const observer = stubObserver()
    const figure = renderFigure()
    expect(observer.observed).toBe(0)
    expect(figure).toHaveAttribute('data-play', 'shown')
  })

  it('stops watching when it leaves the page', () => {
    stubMotion(false)
    const observer = stubObserver()
    const { unmount } = render(<PlayedFigure>drawing</PlayedFigure>)
    unmount()
    expect(observer.disconnected).toBeGreaterThanOrEqual(1)
  })
})
