'use client'

import { useTheme } from 'next-themes'
import { useTranslations } from 'next-intl'
import { changeTheme } from '@/lib/theme/transition'
import { useHydrated } from '@/lib/use-hydrated'

/**
 * Switches between the light and dark themes. Until the active theme is known
 * the button is rendered disabled, so it keeps its place and never offers the
 * wrong action. The theme is only read after hydration: the server cannot know
 * it, and React does not correct attributes that differ during hydration.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const t = useTranslations('theme')
  const hydrated = useHydrated()
  const active = hydrated ? resolvedTheme : undefined
  const isKnown = active === 'light' || active === 'dark'
  const next = active === 'light' ? 'dark' : 'light'

  return (
    <button
      type="button"
      disabled={!isKnown}
      aria-label={next === 'light' ? t('toLight') : t('toDark')}
      onClick={(event) => {
        // The new theme grows from the middle of the switch.
        const box = event.currentTarget.getBoundingClientRect()
        changeTheme(next, setTheme, { x: box.left + box.width / 2, y: box.top + box.height / 2 })
      }}
      className="inline-flex size-11 items-center justify-center sm:h-14 text-muted hover:text-fg disabled:text-subtle"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor">
        <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm0 1.5v11a5.5 5.5 0 0 1 0-11Z" />
      </svg>
    </button>
  )
}
