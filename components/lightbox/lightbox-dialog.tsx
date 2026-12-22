'use client'

import Image from 'next/image'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type SyntheticEvent } from 'react'
import { laidOver, pictureIn } from '@/components/lightbox/fly'
import { thumbnailBox, type ShotView } from '@/components/lightbox/shots'
import { useSwipe, useZoomed } from '@/components/lightbox/use-swipe'
import { BackArrow, SlideArrow } from '@/components/sheet/arrow'
import { isCalm } from '@/lib/motion/calm'
import { dur, ease } from '@/lib/motion/tokens'

export type LightboxLabels = { close: string; previous: string; next: string }

type LightboxDialogProps = {
  /** What the set is called. */
  label: string
  shots: readonly ShotView[]
  /** The one that was pressed. */
  at: number
  labels: LightboxLabels
  onClosed: () => void
}

const curve = (points: readonly number[]) => `cubic-bezier(${points.join(', ')})`

/**
 * Moves the large picture between its own place and the small one's, or not at
 * all where nothing may move or the small one is out of sight. On its way out
 * it sets off from where it is seen: under a finger, or halfway in.
 */
function fly(picture: HTMLElement | null, shot: ShotView, way: 'in' | 'out'): Animation | null {
  const small = isCalm() ? null : thumbnailBox(shot)
  if (!picture || !small || !picture.animate) return null
  const seen = picture.getBoundingClientRect()
  // Its own place can only be measured once nothing moves it any more.
  if (way === 'out') for (const moving of picture.getAnimations()) moving.cancel()
  const place = picture.getBoundingClientRect()
  const over = { transform: laidOver(pictureIn(small, shot.width / shot.height), place) }
  return way === 'in'
    ? picture.animate([over, { transform: 'none' }], { duration: dur.slow * 1000, easing: curve(ease.out) })
    : picture.animate([{ transform: laidOver(seen, place) }, over], { duration: dur.base * 1000, easing: curve(ease.out), fill: 'forwards' })
}

/** Waits until a flight is over, or until it should long have been: a browser that draws no frames never says so, and nobody may be left in the dialog. */
const landed = (flight: Animation | null): Promise<unknown> =>
  flight ? Promise.race([flight.finished.catch(() => undefined), new Promise((over) => setTimeout(over, dur.slow * 1000))]) : Promise.resolve()

/**
 * An image seen large, over the page: a native dialog, so the page behind it
 * is out of reach and Escape closes it. The picture grows out of the small one
 * that was pressed and goes back into the small one it is closed on. The
 * buttons, the arrow keys and a finger go through the set; it ends at both ends.
 */
export function LightboxDialog({ label, shots, at, labels, onClosed }: LightboxDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const picture = useRef<HTMLDivElement>(null)
  const [{ index, way }, setPlace] = useState({ index: at, way: 0 })
  const [leaving, setLeaving] = useState(false)
  const shot = shots[index]

  useLayoutEffect(() => {
    dialog.current?.showModal()
    const flight = fly(picture.current, shots[at], 'in')
    return () => flight?.cancel()
  }, [shots, at])

  // The small one is not there while the large one is: it is one picture.
  useEffect(() => {
    const { link } = shot
    link.setAttribute('data-away', '')
    return () => link.removeAttribute('data-away')
  }, [shot])

  const go = (step: 1 | -1) => {
    if (leaving || !shots[index + step]) return
    setPlace({ index: index + step, way: step })
  }

  const close = async () => {
    if (leaving) return
    setLeaving(true)
    // Further along in its row than it was: bring the small one back in sight first.
    if (index !== at) shot.link.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'instant' })
    await landed(fly(picture.current, shot, 'out'))
    dialog.current?.close()
  }

  const onClose = () => {
    onClosed()
    shot.link.focus({ preventScroll: true })
  }
  const onCancel = (event: SyntheticEvent) => {
    event.preventDefault()
    void close()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') go(1)
    if (event.key === 'ArrowLeft') go(-1)
  }
  const swipe = useSwipe({ across: go, down: () => void close() })
  const zoomed = useZoomed()

  return (
    <dialog ref={dialog} aria-label={label} data-ground="ink" data-leaving={leaving ? '' : undefined} className="lightbox" onClose={onClose} onCancel={onCancel} onKeyDown={onKeyDown}>
      <div aria-hidden="true" className="lightbox-ground" />
      <div className="lightbox-bar">
        <p aria-hidden="true" className="font-mono text-data text-muted">
          {index + 1} / {shots.length}
        </p>
        <button type="button" aria-label={labels.close} onClick={() => void close()} className="strip-button press">
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="m3 3 10 10M13 3 3 13" />
          </svg>
        </button>
      </div>
      <div className="lightbox-stage" data-zoomed={zoomed ? '' : undefined} {...swipe} onClick={(event) => (event.target === event.currentTarget ? void close() : undefined)}>
        <div
          key={shot.src}
          ref={picture}
          className={`lightbox-picture ${shot.tone}`}
          style={{ '--w': shot.width, '--h': shot.height, '--way': way, backgroundImage: shot.preview ? `url("${shot.preview}")` : undefined } as CSSProperties}
        >
          <Image src={shot.src} alt="" width={shot.width} height={shot.height} sizes="100vw" loading="eager" draggable={false} className="h-full w-full" />
        </div>
      </div>
      <div className="lightbox-foot">
        {shots.length > 1 ? (
          <button type="button" aria-label={labels.previous} aria-disabled={index === 0} onClick={() => go(-1)} className="strip-button press">
            <BackArrow />
          </button>
        ) : null}
        <p aria-live="polite" className="lightbox-caption text-small text-pretty">
          {shot.name === shot.caption ? null : <span className="sr-only">{shot.name}. </span>}
          {shot.caption}
        </p>
        {shots.length > 1 ? (
          <button type="button" aria-label={labels.next} aria-disabled={index === shots.length - 1} onClick={() => go(1)} className="strip-button press">
            <SlideArrow />
          </button>
        ) : null}
      </div>
    </dialog>
  )
}
