// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { laidOver, pictureIn } from '@/components/lightbox/fly'
import { Lightbox } from '@/components/lightbox/lightbox'
import { Shot } from '@/components/lightbox/shot'

describe('the flight from a thumbnail', () => {
  it('finds the picture itself in a frame it does not fill', () => {
    expect(pictureIn({ x: 10, y: 20, width: 300, height: 300 }, 2)).toEqual({ x: 10, y: 95, width: 300, height: 150 })
    expect(pictureIn({ x: 0, y: 0, width: 300, height: 300 }, 0.5)).toEqual({ x: 75, y: 0, width: 150, height: 300 })
  })

  it('lays the large picture exactly over the small one', () => {
    expect(laidOver({ x: 100, y: 50, width: 200, height: 100 }, { x: 40, y: 10, width: 800, height: 400 })).toBe('translate(60px, 40px) scale(0.25)')
  })
})

const labels = { close: 'Close', previous: 'Previous image', next: 'Next image' }
const image = (n: number) => ({ src: `/images/shot-${n}.webp`, width: 1200, height: 800 })

function Page() {
  return (
    <>
      <section data-shots="Screens">
        {[1, 2, 3].map((n) => (
          <Shot key={n} image={image(n)} name={`Screens, image ${n} of 3`} openLabel={`View larger: Screens, image ${n} of 3`} caption={n === 3 ? undefined : `What screen ${n} shows`} sizes="50vw" />
        ))}
      </section>
      <Lightbox labels={labels} />
    </>
  )
}

const link = (n: number) => screen.getByRole('link', { name: `View larger: Screens, image ${n} of 3`, hidden: true })

describe('a picture seen large', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) { this.open = true })
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')) })
    // With less motion nothing has to fly, which jsdom could not do.
    document.documentElement.setAttribute('data-calm', '')
  })
  afterEach(() => document.documentElement.removeAttribute('data-calm'))

  it('is a plain link to the file until it is pressed', () => {
    render(<Page />)
    expect(link(1)).toHaveAttribute('href', '/images/shot-1.webp')
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('opens in a dialog named after its set, with its caption and its place', () => {
    render(<Page />)
    fireEvent.click(link(2))
    expect(screen.getByRole('dialog', { name: 'Screens' })).toHaveTextContent('What screen 2 shows')
    expect(screen.getByRole('dialog')).toHaveTextContent('2 / 3')
  })

  it('leaves a click that asks for a new tab to the browser', () => {
    render(<Page />)
    fireEvent.click(link(1), { metaKey: true })
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('goes on with the buttons and the arrow keys, and stops at both ends', () => {
    render(<Page />)
    fireEvent.click(link(2))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(screen.getByRole('button', { name: labels.next }))
    expect(dialog).toHaveTextContent('3 / 3')
    expect(screen.getByRole('button', { name: labels.next })).toHaveAttribute('aria-disabled', 'true')
    fireEvent.keyDown(dialog, { key: 'ArrowRight' })
    expect(dialog).toHaveTextContent('3 / 3')
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' })
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' })
    expect(dialog).toHaveTextContent('1 / 3')
    expect(screen.getByRole('button', { name: labels.previous })).toHaveAttribute('aria-disabled', 'true')
  })

  it('closes even when the browser never says that its way back is over', async () => {
    document.documentElement.removeAttribute('data-calm')
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
    vi.spyOn(HTMLImageElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 10, 300, 200))
    const animate = vi.fn(() => ({ cancel: () => {}, finished: new Promise(() => {}) }))
    Object.assign(Element.prototype, { animate, getAnimations: () => [] })
    vi.useFakeTimers()
    try {
      render(<Page />)
      fireEvent.click(link(1))
      fireEvent.click(screen.getByRole('button', { name: labels.close }))
      expect(animate).toHaveBeenCalledTimes(2)
      await act(() => vi.advanceTimersByTimeAsync(600))
      expect(document.querySelector('dialog')).toBeNull()
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
      vi.restoreAllMocks()
      Reflect.deleteProperty(Element.prototype, 'animate')
      Reflect.deleteProperty(Element.prototype, 'getAnimations')
    }
  })

  it('closes with its button, and gives the focus to the picture it closed on', async () => {
    render(<Page />)
    fireEvent.click(link(1))
    fireEvent.click(screen.getByRole('button', { name: labels.next }))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: labels.close })) })
    expect(document.querySelector('dialog')).toBeNull()
    expect(link(2)).toHaveFocus()
  })
})
