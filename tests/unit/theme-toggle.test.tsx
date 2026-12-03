// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import { ThemeToggle } from '@/components/theme/theme-toggle'

const theme = vi.hoisted(() => ({
  resolvedTheme: undefined as string | undefined,
  setTheme: vi.fn(),
}))

vi.mock('next-themes', () => ({
  useTheme: () => theme,
}))

function renderToggle() {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ThemeToggle />
    </NextIntlClientProvider>,
  )
  return screen.getByRole('button')
}

describe('ThemeToggle', () => {
  beforeEach(() => {
    theme.setTheme.mockClear()
  })

  it('offers the light theme while dark is active', async () => {
    theme.resolvedTheme = 'dark'
    const button = renderToggle()
    expect(button).toHaveAccessibleName(en.theme.toLight)
    await userEvent.click(button)
    expect(theme.setTheme).toHaveBeenCalledExactlyOnceWith('light')
  })

  it('offers the dark theme while light is active', async () => {
    theme.resolvedTheme = 'light'
    const button = renderToggle()
    expect(button).toHaveAccessibleName(en.theme.toDark)
    await userEvent.click(button)
    expect(theme.setTheme).toHaveBeenCalledExactlyOnceWith('dark')
  })

  it('renders a disabled button before the theme is known', async () => {
    theme.resolvedTheme = undefined
    const button = renderToggle()
    expect(button).toBeDisabled()
    await userEvent.click(button)
    expect(theme.setTheme).not.toHaveBeenCalled()
  })

  it('wipes the page when the browser can', async () => {
    theme.resolvedTheme = 'dark'
    const starter = vi.fn((update: () => void) => {
      update()
      return { finished: Promise.resolve() }
    })
    Object.defineProperty(document, 'startViewTransition', { configurable: true, writable: true, value: starter })
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query }))
    // jsdom draws nothing; a canvas that answers is enough for the wipe's masks to be made.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () => ({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: () => {} }) as never,
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => 'data:image/png;base64,AAAA')
    try {
      await userEvent.click(renderToggle())
      expect(starter).toHaveBeenCalledOnce()
      expect(theme.setTheme).toHaveBeenCalledExactlyOnceWith('light')
    } finally {
      Reflect.deleteProperty(document, 'startViewTransition')
      vi.unstubAllGlobals()
      vi.restoreAllMocks()
    }
  })
})
