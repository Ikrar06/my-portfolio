// @vitest-environment jsdom
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { HIDDEN_TRANSITION_SCRIPT } from '@/lib/motion/hidden-transition'

const named = (name: string, message: string) => Object.assign(new Error(message), { name })
const HIDDEN = named('InvalidStateError', 'Transition was aborted because of invalid state. Document hidden')

/** Reports `error` the way React does, and says whether the browser would still print it. */
const printed = (error: unknown) => window.dispatchEvent(new ErrorEvent('error', { error, cancelable: true }))

describe('a change of page the browser gives up because the tab is hidden', () => {
  /** Whoever listens after the head of the page: the error overlay of the dev server, for one. */
  const others = vi.fn()

  beforeAll(() => {
    new Function(HIDDEN_TRANSITION_SCRIPT)()
    window.addEventListener('error', (event) => {
      others()
      // Told, so the test runner need not hear of it as well.
      event.preventDefault()
      event.stopImmediatePropagation()
    })
  })
  beforeEach(() => others.mockClear())

  it('is told to nobody', () => {
    expect(printed(HIDDEN)).toBe(false)
    expect(others).not.toHaveBeenCalled()
  })

  it.each([
    ['another reason to give up a transition', named('InvalidStateError', 'Transition was aborted because of invalid state')],
    ['another error in the same words', named('TypeError', HIDDEN.message)],
    ['any other error', new Error('Document hidden')],
    ['an error without a value', null],
  ])('leaves %s alone', (_, error) => {
    printed(error)
    expect(others).toHaveBeenCalledTimes(1)
  })
})
