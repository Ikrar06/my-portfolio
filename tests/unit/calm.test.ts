// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CALM_ATTRIBUTE, CALM_KEY, choseCalm, forgetCalm, isCalm, setCalm, watchCalm } from '@/lib/motion/calm'

const root = document.documentElement

type Listener = () => void

/** A device whose wish for less motion can be changed while the page is open. */
function device(asks: boolean) {
  const listeners = new Set<Listener>()
  const list = {
    matches: asks,
    addEventListener: (_: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => listeners.delete(listener),
  }
  vi.stubGlobal('matchMedia', () => list)
  return {
    ask(next: boolean) {
      list.matches = next
      for (const listener of [...listeners]) listener()
    },
  }
}

beforeEach(() => {
  forgetCalm()
  window.localStorage.clear()
  root.removeAttribute(CALM_ATTRIBUTE)
  root.removeAttribute('data-motion')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the switch for less motion', () => {
  it('reduces motion for the whole page and remembers it', () => {
    device(false)
    setCalm(true)
    expect(isCalm()).toBe(true)
    expect(window.localStorage.getItem(CALM_KEY)).toBe('1')
  })

  it('frees motion again and forgets the choice', () => {
    device(false)
    setCalm(true)
    setCalm(false)
    expect(isCalm()).toBe(false)
    expect(window.localStorage.getItem(CALM_KEY)).toBeNull()
  })

  it('stops holding blocks back for arrival, so nothing stays hidden', () => {
    device(false)
    root.setAttribute('data-motion', '')
    setCalm(true)
    expect(root.hasAttribute('data-motion')).toBe(false)
  })

  it('cannot free motion on a device that asks for less', () => {
    device(true)
    setCalm(true)
    setCalm(false)
    expect(isCalm()).toBe(true)
  })

  it('still works for this page when the browser will not store anything', () => {
    device(false)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(() => setCalm(true)).not.toThrow()
    expect(isCalm()).toBe(true)
    expect(choseCalm()).toBe(true)
  })

  it('reads a closed storage as no choice', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(choseCalm()).toBe(false)
  })
})

describe('whoever listens', () => {
  it('is told when the switch changes it, and only then', () => {
    device(false)
    const changed = vi.fn()
    const stop = watchCalm(changed)
    setCalm(true)
    setCalm(true)
    expect(changed).toHaveBeenCalledTimes(1)
    stop()
    setCalm(false)
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('is told when the device starts asking for less motion', () => {
    const settings = device(false)
    const changed = vi.fn()
    const stop = watchCalm(changed)
    settings.ask(true)
    expect(isCalm()).toBe(true)
    expect(changed).toHaveBeenCalledTimes(1)
    stop()
  })
})
