// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { drawAssistant } from '@/components/scene/assistant-draw'
import { ANSWERED_ROUND } from '@/components/scene/assistant-pose'

const QUESTION = { answered: 'When?', stopped: 'How do I?' } as const

const root = document.createElement('div')
const stops = (round: keyof typeof QUESTION) => [...root.querySelectorAll<HTMLElement>(`[data-part="ask-${round}"] [data-stop]`)]
const typed = (round: keyof typeof QUESTION) => stops(round).slice(1).filter((letter) => letter.style.opacity === '1').length
/** Which stops the caret stands at: 0 is before the first letter. */
const carets = (round: keyof typeof QUESTION) => stops(round).flatMap((stop, index) => (stop.hasAttribute('data-caret') ? [index] : []))

describe('the question of the assistant as it is typed', () => {
  beforeEach(() => {
    root.innerHTML = Object.entries(QUESTION)
      .map(([round, text]) => `<p data-part="ask-${round}"><span data-stop></span>${[...text].map((letter) => `<span data-stop data-letter>${letter}</span>`).join('')}</p>`)
      .join('')
  })

  it('has its caret before the first letter while nothing is typed', () => {
    drawAssistant(root).frame(0.3)
    expect([typed('answered'), carets('answered')]).toEqual([0, [0]])
  })

  it.each([['answered', 0], ['stopped', ANSWERED_ROUND]] as const)('takes the caret along with the last letter: %s', (round, from) => {
    const { frame } = drawAssistant(root)
    const seen = new Set<number>()
    for (let t = 0.45; t < 1.35; t += 0.02) {
      frame(from + t)
      expect(carets(round)).toEqual([typed(round)])
      seen.add(typed(round))
    }
    expect(seen.size).toBeGreaterThan(QUESTION[round].length - 1)
  })

  it('leaves it standing after the last letter until the question goes', () => {
    const { frame } = drawAssistant(root)
    for (const t of [1.36, 1.45, 1.59]) {
      frame(t)
      expect([typed('answered'), carets('answered')]).toEqual([QUESTION.answered.length, [QUESTION.answered.length]])
    }
    frame(1.6)
    expect(carets('answered')).toEqual([])
  })
})
