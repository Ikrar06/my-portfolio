// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import en from '@/messages/en.json'
import { Footer } from '@/components/site/footer'
import { CONTACT } from '@/data/profile'

function renderFooter() {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <Footer />
    </NextIntlClientProvider>,
  )
  return screen.getByRole('contentinfo')
}

describe('Footer', () => {
  it('links to GitHub, LinkedIn, Instagram and email', () => {
    const footer = renderFooter()
    expect(within(footer).getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', CONTACT.github)
    expect(within(footer).getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', CONTACT.linkedin)
    expect(within(footer).getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', CONTACT.instagram)
    expect(within(footer).getByRole('link', { name: CONTACT.email })).toHaveAttribute('href', `mailto:${CONTACT.email}`)
  })

  it('opens the profiles in a new tab safely', () => {
    const footer = renderFooter()
    for (const name of ['GitHub', 'LinkedIn', 'Instagram']) {
      const link = within(footer).getByRole('link', { name })
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
  })

  it('keeps the oversized wordmark out of the accessibility tree', () => {
    const footer = renderFooter()
    const wordmark = footer.querySelector('[data-wordmark]')
    expect(wordmark).toHaveAttribute('aria-hidden', 'true')
    expect(wordmark).toHaveTextContent('IKRAR')
  })

  it('names the owner and the year in readable text', () => {
    const footer = renderFooter()
    expect(within(footer).getByText(new RegExp(`${new Date().getFullYear()} Ikrar Gempur Tirani`))).toBeInTheDocument()
  })

  it('lets the wordmark print itself once when it scrolls into view', () => {
    const footer = renderFooter()
    const wordmark = footer.querySelector('[data-wordmark]') as HTMLElement
    expect(wordmark.parentElement).toHaveAttribute('data-play', 'shown')
    expect(wordmark.parentElement).toHaveClass('wordmark-field')
  })
})
