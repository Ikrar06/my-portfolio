// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import { SceneHold } from '@/components/scene/scene-hold'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

const show = (locale: 'en' | 'id' = 'en') =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : id}>
      <div data-holds data-testid="box">
        <div data-scene="sulo" />
        <SceneHold name="Sulo" />
      </div>
      <div data-holds data-testid="other" />
    </NextIntlClientProvider>,
  )

describe('the pause button of a scene', () => {
  it('says what pressing it does, and which scene it does it to', () => {
    show()
    expect(screen.getByRole('button', { name: 'Pause animation: Sulo' })).toHaveAttribute('type', 'button')
  })

  it('holds the scenes of its own box and nothing else, and lets them go on when it is pressed again', () => {
    show()
    const box = screen.getByTestId('box')
    fireEvent.click(screen.getByRole('button'))
    expect(box).toHaveAttribute('data-held')
    expect(screen.getByTestId('other')).not.toHaveAttribute('data-held')
    const play = screen.getByRole('button', { name: 'Play animation: Sulo' })
    fireEvent.click(play)
    expect(box).not.toHaveAttribute('data-held')
    expect(screen.getByRole('button', { name: 'Pause animation: Sulo' })).toBe(play)
  })

  it('is named in Indonesian as well', () => {
    show('id')
    expect(screen.getByRole('button', { name: 'Jeda animasi: Sulo' })).toBeInTheDocument()
  })
})
