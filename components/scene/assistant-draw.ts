import { layout } from '@/components/scene/assistant-layout'
import { poseAt, STILL } from '@/components/scene/assistant-pose'
import { drawParts } from '@/lib/scene/draw'

/** Puts moments of the assistant's scene on the page: its parts, and the letters of its questions by count. */
export function drawAssistant(root: HTMLElement) {
  const letters = (['answered', 'stopped'] as const).map((round) => ({ round, all: [...root.querySelectorAll<HTMLElement>(`[data-part="ask-${round}"] [data-letter]`)], count: -1 }))
  /** Updated in place: what the last frame typed, read by the next. */
  let typed = { answered: 0, stopped: 0 }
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
    for (const line of letters) {
      const count = Math.round(typed[line.round] * line.all.length)
      if (count === line.count) continue
      line.count = count
      line.all.forEach((letter, index) => (letter.style.opacity = index < count ? '1' : '0'))
    }
  }

  return { frame, lean: parts.lean, dispose: () => (parts.dispose(), frame(STILL)) }
}
