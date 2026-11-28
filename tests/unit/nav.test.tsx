// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import { Nav } from '@/components/site/nav'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
}))

vi.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'dark', setTheme: vi.fn() }),
}))

function renderNav() {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <Nav />
    </NextIntlClientProvider>,
  )
  return screen.getByRole('navigation', { name: en.nav.label })
}

describe('Nav', () => {
  it('is a navigation landmark with a label', () => {
    expect(renderNav()).toBeInTheDocument()
  })

  it.each([
    [en.nav.work, '/#work'],
    [en.nav.about, '/#about'],
    [en.nav.contact, '/#contact'],
  ])('links %s to its landing section', (name, href) => {
    const nav = renderNav()
    expect(within(nav).getByRole('link', { name })).toHaveAttribute('href', href)
  })

  it('links the name to the home page', () => {
    const nav = renderNav()
    expect(within(nav).getByRole('link', { name: 'Ikrar Gempur Tirani' })).toHaveAttribute('href', '/')
  })

  it('contains the language switch and the theme toggle', () => {
    const nav = renderNav()
    expect(within(nav).getByRole('link', { name: new RegExp(en.locale.switchTo) })).toBeInTheDocument()
    expect(within(nav).getByRole('button', { name: en.theme.toLight })).toBeInTheDocument()
  })
})
