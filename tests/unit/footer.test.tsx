// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { Footer } from '@/components/site/footer'
import { CONTACT, CV_PATH, NAME } from '@/data/profile'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
}))

function renderFooter(locale: 'en' | 'id' = 'en') {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : id}>
      <Footer />
    </NextIntlClientProvider>,
  )
  return screen.getByRole('contentinfo')
}

const t = en.footer

describe('Footer', () => {
  it('says in one line who he is', () => {
    expect(renderFooter()).toHaveTextContent(t.statement)
  })

  it('offers the way round the site: the three sections, all work and the design archive', () => {
    const explore = within(renderFooter()).getByRole('navigation', { name: t.explore })
    const links = within(explore).getAllByRole('link')
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      [en.nav.work, '/#work'],
      [en.nav.about, '/#about'],
      [en.nav.contact, '/#contact'],
      [t.allWork, '/project'],
      [t.designArchive, '/design'],
    ])
  })

  it('links to GitHub, LinkedIn and Instagram, each in a new tab without handing over the opener', () => {
    const elsewhere = within(renderFooter()).getByRole('list', { name: t.elsewhere })
    for (const [name, href] of [['GitHub', CONTACT.github], ['LinkedIn', CONTACT.linkedin], ['Instagram', CONTACT.instagram]] as const) {
      const link = within(elsewhere).getByRole('link', { name })
      expect(link).toHaveAttribute('href', href)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
  })

  it('makes writing to him the action, with the address in sight and the CV beside it', () => {
    const footer = renderFooter()
    expect(within(footer).getByRole('link', { name: new RegExp(t.write) })).toHaveAttribute('href', `mailto:${CONTACT.email}`)
    expect(footer).toHaveTextContent(CONTACT.email)
    const cv = within(footer).getByRole('link', { name: t.cv })
    expect(cv).toHaveAttribute('href', CV_PATH)
    // It opens beside the page for reading; saving it is the reader's choice.
    expect(cv).toHaveAttribute('target', '_blank')
    expect(cv).not.toHaveAttribute('download')
  })

  it('closes with his first name, very large, as decoration: out of the accessibility tree', () => {
    const wordmark = renderFooter().querySelector('[data-wordmark]') as HTMLElement
    expect(wordmark).toHaveAttribute('aria-hidden', 'true')
    expect(wordmark.textContent).toBe('ikrar')
    expect(wordmark.parentElement).toHaveClass('wordmark-field')
  })

  it('offers the two actions as the same controls the hero uses', () => {
    const footer = renderFooter()
    expect(within(footer).getByRole('link', { name: new RegExp(t.write) })).toHaveAttribute('data-variant', 'primary')
    expect(within(footer).getByRole('link', { name: t.cv })).toHaveAttribute('data-variant', 'secondary')
  })

  it('carries the year and his full name', () => {
    expect(renderFooter()).toHaveTextContent(`© ${new Date().getFullYear()} ${NAME}`)
  })

  it('reads in Indonesian on the Indonesian site, with links that stay there', () => {
    const footer = renderFooter('id')
    expect(footer).toHaveTextContent(id.footer.statement)
    expect(within(footer).getByRole('link', { name: id.footer.allWork })).toHaveAttribute('href', '/id/project')
  })
})
