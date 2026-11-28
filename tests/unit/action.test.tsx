// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Action } from '@/components/sheet/action'

describe('Action', () => {
  it('is a link to its destination', () => {
    render(<Action href="#work" variant="primary">View work</Action>)
    expect(screen.getByRole('link', { name: 'View work' })).toHaveAttribute('href', '#work')
  })

  it('marks its variant so the two can be told apart', () => {
    render(
      <>
        <Action href="#a" variant="primary">A</Action>
        <Action href="#b" variant="secondary">B</Action>
      </>,
    )
    expect(screen.getByRole('link', { name: 'A' })).toHaveAttribute('data-variant', 'primary')
    expect(screen.getByRole('link', { name: 'B' })).toHaveAttribute('data-variant', 'secondary')
  })

  it('offers a file as a download', () => {
    render(<Action href="/cv/file.pdf" variant="secondary" download>Download CV</Action>)
    expect(screen.getByRole('link', { name: 'Download CV' })).toHaveAttribute('download')
  })

  it('opens an external site in a new tab without handing over the opener', () => {
    render(<Action href="https://github.com/Ikrar06" variant="secondary" external>GitHub</Action>)
    const link = screen.getByRole('link', { name: 'GitHub' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('stays in the same tab by default', () => {
    render(<Action href="#work" variant="primary">View work</Action>)
    const link = screen.getByRole('link', { name: 'View work' })
    expect(link).not.toHaveAttribute('target')
    expect(link).not.toHaveAttribute('download')
  })

  it('changes colour at once under the pointer: the site has no eased motion', () => {
    render(<Action href="/x" variant="primary">Go</Action>)
    expect(screen.getByRole('link', { name: 'Go' }).className).not.toMatch(/\btransition|\bduration-|\bease-/)
  })
})
