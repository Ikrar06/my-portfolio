// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { Contact } from '@/components/landing/contact'
import { CONTACT } from '@/data/profile'

const tree = (locale: 'en' | 'id' = 'en') => (
  <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : id}>
    <Contact />
  </NextIntlClientProvider>
)

describe('Contact', () => {
  it('is a section named by its heading', () => {
    render(tree())
    expect(screen.getByRole('region', { name: en.contact.title })).toHaveAttribute('id', 'contact')
  })

  it('says what he is open to, in the page language', () => {
    render(tree('id'))
    expect(screen.getByText(id.contact.lead)).toBeInTheDocument()
  })

  it('offers the email address as a link that opens a new message', () => {
    render(tree())
    expect(screen.getByRole('link', { name: CONTACT.email })).toHaveAttribute('href', `mailto:${CONTACT.email}`)
  })

  it('sets the email address larger than anything else in the section', () => {
    render(tree())
    expect(screen.getByRole('link', { name: CONTACT.email }).className).toMatch(/\bcontact-email\b/)
  })

  it.each([
    ['GitHub', CONTACT.github],
    ['LinkedIn', CONTACT.linkedin],
    ['Instagram', CONTACT.instagram],
  ])('links to %s in a new tab without handing over the opener', (name, href) => {
    render(tree())
    const region = screen.getByRole('region', { name: en.contact.title })
    const link = within(region).getByRole('link', { name: new RegExp(name) })
    expect(link).toHaveAttribute('href', href)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('holds the message form', () => {
    render(tree())
    expect(screen.getByRole('group', { name: en.contact.form.legend })).toBeInTheDocument()
  })

  it('tells a visitor without JavaScript to use email instead', () => {
    const html = renderToString(tree())
    expect(html).toMatch(new RegExp(`<noscript>.*${en.contact.noscript}.*</noscript>`, 's'))
  })
})
