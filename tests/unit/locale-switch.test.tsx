// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { LocaleSwitch } from '@/components/locale-switch'

const nextPathname = vi.hoisted(() => ({ value: '/' }))

vi.mock('next/navigation', () => ({
  usePathname: () => nextPathname.value,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
}))

function renderSwitch(locale: 'en' | 'id', pathname: string) {
  nextPathname.value = pathname
  const messages = locale === 'en' ? en : id
  render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <LocaleSwitch />
    </NextIntlClientProvider>,
  )
  return screen.getByRole('link')
}

describe('LocaleSwitch', () => {
  it('links an English page to its Indonesian twin', () => {
    const link = renderSwitch('en', '/project/x')
    expect(link).toHaveAttribute('href', '/id/project/x')
    expect(link).toHaveAttribute('hreflang', 'id')
  })

  it('links an Indonesian page to its English twin', () => {
    const link = renderSwitch('id', '/id/project/x')
    expect(link.getAttribute('href')).toMatch(/^(\/en)?\/project\/x$/)
    expect(link).toHaveAttribute('hreflang', 'en')
  })

  it('starts its accessible name with the visible code and says what it does', () => {
    const link = renderSwitch('en', '/')
    expect(link).toHaveAccessibleName(`ID, ${en.locale.switchTo}`)
  })

  it('marks its text as the target language', () => {
    expect(renderSwitch('id', '/id')).toHaveAttribute('lang', 'en')
  })
})
