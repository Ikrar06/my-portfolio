import { approach } from '@/lib/motion/eye-follow'
import { isCalm, watchCalm } from '@/lib/motion/calm'
import { FINE_POINTER } from '@/lib/motion/use-media'
import { sceneTiming } from '@/lib/motion/tokens'

/**
 * One loop for every scene on the page. A scene says what it looks like at a
 * moment and nothing more; this decides which moment it is. A scene runs while
 * it is on screen and the tab is in front, and starts its story over when it
 * comes back into view. It opens on the picture the page was sent with, its
 * `still`, holds that a moment and goes on from there, so nobody ever sees a
 * finished picture blink out and an empty card in its place. With
 * `?t=<seconds>` in the address every scene stands at that moment, for tests
 * and pictures; for a person who asked for less motion it stands at `still`.
 *
 * The switch in the footer stops every scene the same way (lib/motion/calm.ts);
 * `standing` is the one place that decides it. The button on a scene's own
 * card stops that one alone (`holdScenes`).
 */
export type Scene = {
  /** Draws the scene at `t` seconds after it came into view. */
  frame: (t: number) => void
  /** The moment shown when nothing may move: everything there, nothing on its way. */
  still: number
  /**
   * The moment the story opens on when it comes into view: `still` unless said
   * otherwise. For a drawing that is built up before the reader's eyes, 0.
   */
  opens?: number
  /** Where the pointer is over the card, from -1 to 1 each way; 0, 0 when it is not. */
  lean?: (x: number, y: number) => void
}

type Point = { x: number; y: number }
/** `wait` is what is left of the moment a scene holds its opening picture. */
type Playing = { scene: Scene; t: number; wait: number; visible: boolean; held: boolean; lean: Point; toward: Point }

const STRAIGHT: Point = { x: 0, y: 0 }
/** Closer than this the lean has arrived. */
const SETTLED = 0.002
/** A scene counts as on screen once this much of it is. */
const ON_SCREEN = 0.2
/** On an element, every scene inside it stands where it is. */
const HELD = 'data-held'

/** Updated in place: the state of a loop that runs every frame, and nothing outside sees it. */
const playing = new Map<Element, Playing>()
let observer: IntersectionObserver | null = null
let request = 0
let last = 0

/** The moment `?t=` asks for, or null. */
export function frozenAt(search: string): number | null {
  const asked = new URLSearchParams(search).get('t')
  const t = Number(asked)
  return asked && Number.isFinite(t) && t >= 0 ? t : null
}

const matches = (query: string) => window.matchMedia?.(query).matches ?? false

/** The moment a scene must stand at, or null when it may run. */
const standing = (scene: Scene): number | null => frozenAt(window.location.search) ?? (isCalm() ? scene.still : null)

const away = ({ lean, toward }: Playing) => Math.abs(lean.x - toward.x) > SETTLED || Math.abs(lean.y - toward.y) > SETTLED

/** Where a story begins, and how long it stands there: one that opens on its whole picture lets it be seen first. */
const opening = ({ opens, still }: Scene) => ({ t: opens ?? still, wait: opens === undefined ? sceneTiming.hold : 0 })
const running = ({ visible, held }: Playing) => visible && !held

function tick(now: number) {
  request = 0
  const seconds = last ? Math.min((now - last) / 1000, sceneTiming.longestFrame) : 0
  last = now
  for (const play of playing.values()) {
    if (!running(play)) continue
    if (play.wait > 0) play.wait -= seconds
    else {
      play.t += seconds
      play.scene.frame(play.t)
    }
    if (!play.scene.lean || !away(play)) continue
    play.lean = {
      x: approach(play.lean.x, play.toward.x, seconds, sceneTiming.tilt.k),
      y: approach(play.lean.y, play.toward.y, seconds, sceneTiming.tilt.k),
    }
    play.scene.lean(play.lean.x, play.lean.y)
  }
  wake()
}

function sleep() {
  cancelAnimationFrame(request)
  request = 0
  last = 0
}

function wake() {
  const any = [...playing.values()].some(running)
  if (!any || document.hidden) sleep()
  else if (!request) request = requestAnimationFrame(tick)
}

function watch(entries: IntersectionObserverEntry[]) {
  for (const { target, isIntersecting, intersectionRatio } of entries) {
    const play = playing.get(target)
    if (!play) continue
    if (!isIntersecting) {
      play.visible = false
      // One that was stopped by hand stays as it was left.
      if (play.held) continue
      Object.assign(play, opening(play.scene))
      play.scene.frame(play.t)
    } else if (intersectionRatio >= ON_SCREEN) play.visible = true
  }
  wake()
}

function join(el: Element, scene: Scene) {
  if (!observer) {
    observer = new IntersectionObserver(watch, { threshold: [0, ON_SCREEN] })
    document.addEventListener('visibilitychange', wake)
  }
  const from = opening(scene)
  playing.set(el, { scene, ...from, visible: false, held: el.closest(`[${HELD}]`) !== null, lean: STRAIGHT, toward: STRAIGHT })
  scene.frame(from.t)
  observer.observe(el)
}

/**
 * Stops every scene inside `box` where it is, or lets them go on from there.
 * It is kept on the element, so a scene that is loaded later is held as well.
 */
export function holdScenes(box: Element, on: boolean): void {
  box.toggleAttribute(HELD, on)
  for (const [el, play] of playing) if (box.contains(el)) play.held = on
  wake()
}

function leave(el: Element) {
  playing.delete(el)
  observer?.unobserve(el)
  if (playing.size > 0) return
  observer?.disconnect()
  observer = null
  document.removeEventListener('visibilitychange', wake)
  sleep()
}

/** Tells a scene where the pointer is over `card`, until the returned function is called. */
function followLean(el: Element, card: HTMLElement): () => void {
  const toward = (to: Point) => {
    const play = playing.get(el)
    if (play) play.toward = to
  }
  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    const { left, top, width, height } = card.getBoundingClientRect()
    toward({ x: ((event.clientX - left) / width) * 2 - 1, y: ((event.clientY - top) / height) * 2 - 1 })
  }
  const onLeave = () => toward(STRAIGHT)
  card.addEventListener('pointermove', onMove, { passive: true })
  card.addEventListener('pointerleave', onLeave)
  return () => {
    card.removeEventListener('pointermove', onMove)
    card.removeEventListener('pointerleave', onLeave)
  }
}

/** Plays `scene` on `el` until the returned function is called. The scene leans after a pointer over `card`. */
export function playScene(el: Element, scene: Scene, card: HTMLElement | null): () => void {
  let stop = () => {}

  const start = () => {
    stop()
    scene.lean?.(0, 0)
    const moment = standing(scene)
    if (moment !== null || typeof IntersectionObserver !== 'function') {
      scene.frame(moment ?? scene.still)
      stop = () => {}
      return
    }
    join(el, scene)
    const unfollow = card && matches(FINE_POINTER) ? followLean(el, card) : () => {}
    stop = () => {
      unfollow()
      leave(el)
    }
  }

  start()
  const unwatch = watchCalm(start)
  return () => {
    unwatch()
    stop()
  }
}
