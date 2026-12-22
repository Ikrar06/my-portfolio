import { useRef, useSyncExternalStore, type PointerEvent } from 'react'

/** Pixels a finger has to travel before letting go means "the next one" or "close". */
const FAR = { across: 56, down: 96 } as const
/** Across counts only when it is clearly more than down, and the other way round. */
const CLEARLY = 1.4

type Swipes = { across: (way: 1 | -1) => void; down: () => void }

/** The picture was made larger with two fingers: then one finger looks around in it. */
const isZoomed = () => (window.visualViewport?.scale ?? 1) > 1.01

const onZoom = (told: () => void) => {
  window.visualViewport?.addEventListener('resize', told)
  return () => window.visualViewport?.removeEventListener('resize', told)
}

/** The same, for the stylesheet: what a finger may do is settled before it touches the screen. */
export const useZoomed = () => useSyncExternalStore(onZoom, isZoomed, () => false)

/**
 * A finger on the picture takes it along, and let go far enough from where it
 * began it goes to the next one, or away. A mouse has the buttons instead.
 */
export function useSwipe({ across, down }: Swipes) {
  const from = useRef<{ id: number; x: number; y: number } | null>(null)

  const travelled = ({ pointerId, clientX, clientY }: PointerEvent) => {
    const start = from.current
    return start && start.id === pointerId ? { x: clientX - start.x, y: clientY - start.y } : null
  }
  const settle = (el: Element) => {
    from.current = null
    const picture = el.firstElementChild as HTMLElement | null
    picture?.removeAttribute('data-dragged')
    if (picture) picture.style.translate = ''
  }

  return {
    onPointerDown: (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || !event.isPrimary || isZoomed()) return
      from.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    },
    onPointerMove: (event: PointerEvent) => {
      const by = travelled(event)
      const picture = event.currentTarget.firstElementChild as HTMLElement | null
      if (!by || !picture) return
      picture.setAttribute('data-dragged', '')
      picture.style.translate = Math.abs(by.x) > Math.abs(by.y) ? `${by.x}px 0` : `0 ${Math.max(0, by.y)}px`
    },
    onPointerUp: (event: PointerEvent) => {
      const by = travelled(event)
      settle(event.currentTarget)
      if (!by) return
      if (Math.abs(by.x) > FAR.across && Math.abs(by.x) > Math.abs(by.y) * CLEARLY) across(by.x < 0 ? 1 : -1)
      else if (by.y > FAR.down && by.y > Math.abs(by.x) * CLEARLY) down()
    },
    onPointerCancel: (event: PointerEvent) => settle(event.currentTarget),
  }
}
