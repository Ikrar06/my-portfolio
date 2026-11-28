'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'

/**
 * Follows the device preference on a first visit and remembers an explicit
 * choice afterwards. The active theme is a class on <html>: `light` or `dark`.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      themes={['light', 'dark']}
    >
      {children}
    </NextThemesProvider>
  )
}
