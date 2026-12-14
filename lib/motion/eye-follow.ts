import { selTiming } from '@/lib/motion/tokens'

/**
 * One loop for every pair of eyes that follows the pointer. It listens to the
 * pointer once, asks for frames only while some eyes still have to travel, and
 * leaves out faces that are off screen. Nothing runs while the tab is hidden.
 */
type Look = { x: number; y: number }
type Face = { current: Look; target: Look; visible: boolean; look: (x: number, y: number) => void }

const { eyeFollowMax: MAX, eyeFollowK: K } = selTiming
const AHEAD: Look = { x: 0, y: 0 }
/** Grid units; closer than this the eyes have arrived. */
const SETTLED = 0.02
/** Seconds. A longer pause between frames (a busy page) does not make the eyes jump. */
const LONGEST_FRAME = 0.05
/** How far away the pointer must be, in widths of the face, for the eyes to turn all the way. */
const FULL_TURN = 2

/** Updated in place: this is the state of a loop that runs every frame, and nothing outside sees it. */
const faces = new Map<Element, Face>()
let observer: IntersectionObserver | null = null
let pointer: Look | null = null
/** What holds the eyes instead of the pointer, for as long as it has the keyboard's focus. */
let held: Element | null = null
let frame = 0
let last = 0

/** Where the eyes look for a pointer this far from the middle of a face of this width. */
export function glance(dx: number, dy: number, width: number): Look {
  const distance = Math.hypot(dx, dy)
  if (distance === 0) return AHEAD
  const turn = Math.min(1, distance / (width * FULL_TURN))
  return { x: (dx / distance) * turn * MAX.x, y: (dy / distance) * turn * MAX.y }
}

/** Exponential smoothing: the same speed at 60 and at 120 frames a second. */
export const approach = (from: number, to: number, seconds: number) => from + (to - from) * (1 - Math.exp(-K * seconds))

const arrived = ({ current, target }: Face) => Math.abs(target.x - current.x) < SETTLED && Math.abs(target.y - current.y) < SETTLED

function step(now: number) {
  frame = 0
  const seconds = last ? Math.min((now - last) / 1000, LONGEST_FRAME) : 1 / 60
  last = now
  let travelling = false
  for (const face of faces.values()) {
    if (!face.visible || arrived(face)) continue
    face.current = { x: approach(face.current.x, face.target.x, seconds), y: approach(face.current.y, face.target.y, seconds) }
    face.look(face.current.x, face.current.y)
    if (!arrived(face)) travelling = true
  }
  if (travelling) wake()
  else last = 0
}

function wake() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(step)
}

const middleOf = (el: Element): Look => {
  const box = el.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

/** Reads where every visible face is, once, before any eye is moved. */
function aim() {
  let travelling = false
  const goal = held ? middleOf(held) : pointer
  for (const [el, face] of faces) {
    if (!face.visible) continue
    if (!goal) face.target = AHEAD
    else {
      const box = el.getBoundingClientRect()
      face.target = glance(goal.x - box.left - box.width / 2, goal.y - box.top - box.height / 2, box.width || 1)
    }
    if (!arrived(face)) travelling = true
  }
  if (travelling) wake()
}

const onMove = (event: PointerEvent | MouseEvent) => {
  pointer = { x: event.clientX, y: event.clientY }
  aim()
}
const onLeave = () => {
  pointer = null
  aim()
}
const onVisibility = () => {
  if (document.hidden) {
    cancelAnimationFrame(frame)
    frame = 0
    last = 0
  } else wake()
}

function start() {
  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const face = faces.get(entry.target)
      if (face) face.visible = entry.isIntersecting
    }
    // A face that scrolls into view looks at where the pointer is now, not where it was.
    aim()
  })
}

function stop() {
  window.removeEventListener('pointermove', onMove)
  document.documentElement.removeEventListener('pointerleave', onLeave)
  document.removeEventListener('visibilitychange', onVisibility)
  observer?.disconnect()
  observer = null
  cancelAnimationFrame(frame)
  frame = 0
  last = 0
  pointer = null
  held = null
}

/** Every following face looks at `el` until this is called with null: what a pointer over it does, for the keyboard. */
export function lookAt(el: Element | null) {
  held = el
  aim()
}

/** Calls `look` with where the eyes of `el` should be, in grid units, until the returned function is called. */
export function followPointer(el: Element, look: Face['look']): () => void {
  if (faces.size === 0) start()
  faces.set(el, { current: AHEAD, target: AHEAD, visible: false, look })
  observer?.observe(el)
  return () => {
    faces.delete(el)
    observer?.unobserve(el)
    look(0, 0)
    if (faces.size === 0) stop()
  }
}
