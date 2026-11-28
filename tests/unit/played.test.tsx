// @vitest-environment jsdom
import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Played } from '@/components/sheet/played'

afterEach(() => vi.unstubAllGlobals())

describe('Played', () => {
  it('is a plain block, complete, wherever the browser cannot watch it', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const { container } = render(<Played className="field">name</Played>)
    const block = container.firstElementChild as HTMLElement
    expect(block.tagName).toBe('DIV')
    expect(block).toHaveAttribute('data-play', 'shown')
    expect(block).toHaveClass('field')
    expect(block).toHaveTextContent('name')
  })

  it('waits out of sight and plays once on entering, like a figure', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query }))
    let report: (ratio: number) => void = () => {}
    class FakeObserver {
      constructor(callback: IntersectionObserverCallback) {
        report = (ratio) => act(() => callback([{ intersectionRatio: ratio } as IntersectionObserverEntry], this as unknown as IntersectionObserver))
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const { container } = render(<Played>name</Played>)
    const block = container.firstElementChild as HTMLElement
    report(0)
    expect(block).toHaveAttribute('data-play', 'armed')
    report(1)
    expect(block).toHaveAttribute('data-play', 'entered')
  })
})
