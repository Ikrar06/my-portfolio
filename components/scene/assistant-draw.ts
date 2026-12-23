import { layout, type Typed } from '@/components/scene/assistant-layout'
import { poseAt, STILL } from '@/components/scene/assistant-pose'
import { drawParts } from '@/lib/scene/draw'

/** A question on the page: the stops its caret can stand at, before the first letter and after each. */
function lineOf(root: HTMLElement, round: 'answered' | 'stopped') {
  const [start, ...letters] = root.querySelectorAll<HTMLElement>(`[data-part="ask-${round}"] [data-stop]`)
  let written = ''

  return (typed: Typed) => {
    const count = Math.round(typed[round] * letters.length)
    const now = `${count}|${typed.caret}`
    if (now === written) return
    written = now
    letters.forEach((letter, index) => (letter.style.opacity = index < count ? '1' : '0'))
    ;[start, ...letters].forEach((stop, index) => stop?.toggleAttribute('data-caret', typed.caret && index === count))
  }
}

/** Puts moments of the assistant's scene on the page: its parts, and the letters of its questions by count, with the caret after the last. */
export function drawAssistant(root: HTMLElement) {
  const lines = [lineOf(root, 'answered'), lineOf(root, 'stopped')]
  /** Updated in place: what the last frame typed, read by the next. */
  let typed: Typed = { answered: 0, stopped: 0, caret: false }
  const parts = drawParts(
    root,
    (t) => {
      const at = layout(poseAt(t))
      typed = at.typed
      return at.parts
    },
    STILL,
  )

  function frame(t: number) {
    parts.frame(t)
    for (const write of lines) write(typed)
  }

  return { frame, lean: parts.lean, dispose: () => (parts.dispose(), frame(STILL)) }
}
